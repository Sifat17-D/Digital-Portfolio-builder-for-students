/**
 * ChimpMatic Lite - REST API Integration
 *
 * @package ChimpMatic_Lite
 */

'use strict';

// Browser Console Logger
(function() {
	if (typeof chimpmaticLite === 'undefined' || !chimpmaticLite.loggingEnabled) {
		return;
	}

	const originalConsole = {
		log: console.log,
		info: console.info,
		warn: console.warn,
		error: console.error,
		debug: console.debug
	};

	async function sendLogToServer(level, message, ...args) {
		let formattedMessage = message;
		let dataString = '';

		if (args.length > 0) {
			try {
				dataString = args.map(arg => typeof arg === 'object' ? JSON.stringify(arg, null, 2) : String(arg)).join(' | ');
				formattedMessage += ' ' + dataString;
			} catch (e) {
				dataString = '[Unable to stringify arguments]';
			}
		}

		try {
			await fetch(`${chimpmaticLite.restUrl}logs/browser`, {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
					'X-WP-Nonce': chimpmaticLite.restNonce
				},
				body: JSON.stringify({ level, message: formattedMessage, data: dataString })
			});
		} catch (error) {
			originalConsole.error('[ChimpMatic Lite] Failed to send log to server:', error);
		}
	}

	['log', 'info', 'warn', 'error', 'debug'].forEach(level => {
		console[level] = function(...args) {
			originalConsole[level].apply(console, args);
			const message = args[0] ? String(args[0]) : '';
			sendLogToServer(level, message, ...args.slice(1));
		};
	});
})();

// Main Application
document.addEventListener('DOMContentLoaded', function() {
	if (typeof chimpmaticLite === 'undefined') {
		return;
	}

	const isProFieldPanelActive = !!document.getElementById('chm_panel_gencamposygrupos');

	function getFormId() {
		const dataContainer = document.getElementById('cmatic_data');
		return dataContainer?.dataset?.formId ? parseInt(dataContainer.dataset.formId, 10) || 0 : 0;
	}

	function getApiValid() {
		const dataContainer = document.getElementById('cmatic_data');
		return dataContainer?.dataset?.apiValid || '0';
	}

	async function fetchMailchimpLists(formId, apiKey) {
		const response = await fetch(`${chimpmaticLite.restUrl}lists`, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
				'X-WP-Nonce': chimpmaticLite.restNonce
			},
			body: JSON.stringify({ form_id: formId, api_key: apiKey })
		});

		const data = await response.json();
		if (!response.ok) throw new Error(data.message || 'Failed to fetch lists');
		return data;
	}

	async function getDebugLog() {
		const response = await fetch(`${chimpmaticLite.restUrl}logs`, {
			method: 'GET',
			headers: { 'X-WP-Nonce': chimpmaticLite.restNonce }
		});

		const data = await response.json();
		if (!response.ok) throw new Error(data.message || 'Failed to fetch log');
		return data;
	}

	async function clearDebugLog() {
		const response = await fetch(`${chimpmaticLite.restUrl}logs`, {
			method: 'DELETE',
			headers: { 'X-WP-Nonce': chimpmaticLite.restNonce }
		});

		const data = await response.json();
		if (!response.ok) throw new Error(data.message || 'Failed to clear log');
		return data;
	}

	function findBestMatch(mergeTag, fieldName, cf7Tags) {
		if (!mergeTag || !cf7Tags || cf7Tags.length === 0) return null;

		const normalize = str => String(str).toLowerCase().replace(/[^a-z0-9]/g, '');
		const normalizedTag = normalize(mergeTag);
		const normalizedName = normalize(fieldName);

		const keywordMappings = {
			email: ['email', 'mail', 'correo'],
			emailaddress: ['email', 'mail'],
			fname: ['name', 'firstname', 'first', 'nombre', 'your-name'],
			firstname: ['name', 'firstname', 'first', 'nombre'],
			lname: ['lastname', 'last', 'apellido', 'surname'],
			lastname: ['lastname', 'last', 'apellido'],
			name: ['name', 'nombre', 'your-name'],
			fullname: ['name', 'fullname', 'nombre'],
			phone: ['phone', 'tel', 'telefono', 'mobile', 'cell'],
			mobilephone: ['phone', 'tel', 'mobile', 'cell'],
			address: ['address', 'direccion', 'street'],
			address1: ['address', 'address1', 'street'],
			address2: ['address2', 'apt', 'suite'],
			city: ['city', 'ciudad'],
			state: ['state', 'province', 'region', 'estado'],
			zip: ['zip', 'postal', 'postcode'],
			country: ['country', 'pais'],
			company: ['company', 'organization', 'empresa', 'org'],
			website: ['website', 'url', 'web', 'sitio'],
			birthday: ['birthday', 'birth', 'dob', 'cumpleanos'],
			message: ['message', 'comments', 'mensaje', 'nota', 'your-message']
		};

		for (const [mcKeyword, cf7Keywords] of Object.entries(keywordMappings)) {
			if (normalizedTag.includes(mcKeyword) || normalizedName.includes(mcKeyword)) {
				for (const cf7Keyword of cf7Keywords) {
					const match = cf7Tags.find(tag => normalize(tag.name || tag).includes(cf7Keyword));
					if (match) return match.name || match;
				}
			}
		}

		for (const tag of cf7Tags) {
			const tagName = normalize(tag.name || tag);
			if (normalizedTag.includes(tagName) || tagName.includes(normalizedTag)) return tag.name || tag;
			if (normalizedName.includes(tagName) || tagName.includes(normalizedName)) return tag.name || tag;
		}

		return null;
	}

	function applyFuzzyMatching(mergeFields) {
		const cf7Tags = [];
		const sampleDropdown = document.getElementById('wpcf7-mailchimp-field3');
		if (sampleDropdown) {
			Array.from(sampleDropdown.options).forEach(option => {
				if (option.value && option.value.trim() !== '' && option.value !== ' ') {
					cf7Tags.push({ name: option.value });
				}
			});
		}

		if (cf7Tags.length === 0) return;

		const fieldMappings = [
			{ id: 'field3', index: 0 },
			{ id: 'field4', index: 1 },
			{ id: 'field5', index: 2 },
			{ id: 'field6', index: 3 },
			{ id: 'field7', index: 4 },
			{ id: 'field8', index: 5 }
		];

		fieldMappings.forEach(mapping => {
			const mergeField = mergeFields[mapping.index];
			if (!mergeField) return;

			const dropdown = document.getElementById(`wpcf7-mailchimp-${mapping.id}`);
			if (!dropdown) return;

			if (dropdown.value && dropdown.value.trim() !== '' && dropdown.value !== ' ') return;

			const bestMatch = findBestMatch(mergeField.tag, mergeField.name, cf7Tags);
			if (bestMatch) dropdown.value = bestMatch;
		});
	}

	function updateFieldLabels(mergeFields) {
		const fieldMappings = [
			{ id: 'field3', index: 0 },
			{ id: 'field4', index: 1 },
			{ id: 'field5', index: 2 },
			{ id: 'field6', index: 3 },
			{ id: 'field7', index: 4 },
			{ id: 'field8', index: 5 }
		];

		fieldMappings.forEach(mapping => {
			const label = document.querySelector(`label[for="wpcf7-mailchimp-${mapping.id}"]`);
			const container = label ? label.closest('.mcee-container') : null;

			if (mergeFields[mapping.index]) {
				const field = mergeFields[mapping.index];
				if (label) {
					const requiredBadge = field.tag === 'EMAIL' ? '<span class="mce-required">Required</span>' : '';
					label.innerHTML = `${field.name} - *|${field.tag}|* <span class="mce-type">${field.type}</span> ${requiredBadge}`;
				}
				if (container) container.style.display = '';
			} else {
				if (container) container.style.display = 'none';
			}
		});

		applyFuzzyMatching(mergeFields);
	}

	function renderListsDropdown(listsData, currentSelection) {
		const { api_valid, lists, total } = listsData;

		const dataContainer = document.getElementById('cmatic_data');
		if (dataContainer) dataContainer.dataset.apiValid = api_valid ? '1' : '0';

		const label = document.getElementById('cmatic-audiences-label');
		if (label) {
			label.textContent = api_valid && total > 0 ? `Total Mailchimp Audiences: ${total}` : 'Mailchimp Audiences';
		}

		let optionsHtml = '';

		if (api_valid && total > 0) {
			let selectedAudience = currentSelection;
			if (!selectedAudience && lists.length > 0) selectedAudience = lists[0].id;

			lists.forEach((list, index) => {
				const selected = selectedAudience === list.id ? ' selected' : '';
				const optionText = `${index + 1}:${list.member_count} ${list.name}  ${list.field_count} fields #${list.id}`;
				optionsHtml += `<option value="${list.id}"${selected}>${optionText}</option>`;
			});
		}

		return optionsHtml;
	}

	function updateSubmitdivApiStatus(isValid) {
		const versionInfo = document.getElementById('chimpmatic-version-info');
		if (!versionInfo) return;

		const statusText = versionInfo.querySelector('.chmm');
		if (!statusText) return;

		if (isValid) {
			statusText.classList.remove('invalid');
			statusText.classList.add('valid');
			statusText.textContent = 'API Connected';
		} else {
			statusText.classList.remove('valid');
			statusText.classList.add('invalid');
			statusText.textContent = 'API Inactive';
		}
	}

	function updateLiteBadgeStatus(status) {
		const liteBadge = document.querySelector('.cm-lite');
		if (!liteBadge) return;

		liteBadge.classList.remove('cm-status-neutral', 'cm-status-connected', 'cm-status-error');

		if (status === 'connected') liteBadge.classList.add('cm-status-connected');
		else if (status === 'error') liteBadge.classList.add('cm-status-error');
		else liteBadge.classList.add('cm-status-neutral');
	}

	// Fetch Mailchimp Lists Button
	const fetchListsButton = document.getElementById('chm_activalist');
	if (fetchListsButton) {
		fetchListsButton.addEventListener('click', async function(event) {
			event.preventDefault();

			const apiKeyInput = document.getElementById('cmatic-api');
			const selectElement = document.getElementById('wpcf7-mailchimp-list');

			if (!apiKeyInput || !selectElement) return;

			const formId = getFormId();
			const isMasked = apiKeyInput.dataset.isMasked === '1';
			const apiKey = (isMasked && apiKeyInput.dataset.realKey) ? apiKeyInput.dataset.realKey : apiKeyInput.value.trim();

			if (!formId || !apiKey) {
				alert('Please enter a valid API key.');
				updateSubmitdivApiStatus(false);
				updateLiteBadgeStatus('neutral');

				document.querySelectorAll('.chmp-active').forEach(el => {
					el.classList.remove('chmp-active');
					el.classList.add('chmp-inactive');
				});

				const newUserSection = document.getElementById('chmp-new-user');
				if (newUserSection) {
					newUserSection.classList.remove('chmp-inactive');
					newUserSection.classList.add('chmp-active');
				}
				return;
			}

			const originalText = fetchListsButton.value || fetchListsButton.textContent;
			fetchListsButton.disabled = true;
			if (fetchListsButton.tagName === 'INPUT') fetchListsButton.value = 'Syncing Audiences...';
			else fetchListsButton.textContent = 'Syncing Audiences...';

			try {
				const data = await fetchMailchimpLists(formId, apiKey);

				const currentSelection = selectElement.value || '';
				selectElement.innerHTML = renderListsDropdown(data, currentSelection);

				attachFetchFieldsListeners();

				const newListDropdown = document.getElementById('wpcf7-mailchimp-list');
				if (newListDropdown && newListDropdown.value) {
					if (isProFieldPanelActive) {
						newListDropdown.dispatchEvent(new Event('change', { bubbles: true }));
					} else {
						fetchFieldsForSelectedList();
					}
				}

				if (data.api_valid) {
					updateSubmitdivApiStatus(true);
					updateLiteBadgeStatus('connected');

					document.querySelectorAll('.chmp-inactive').forEach(el => {
						el.classList.remove('chmp-inactive');
						el.classList.add('chmp-active');
					});

					const newUserSection = document.getElementById('chmp-new-user');
					if (newUserSection) {
						newUserSection.classList.remove('chmp-active');
						newUserSection.classList.add('chmp-inactive');
					}
				} else {
					updateSubmitdivApiStatus(false);
					updateLiteBadgeStatus('error');

					document.querySelectorAll('.chmp-active').forEach(el => {
						el.classList.remove('chmp-active');
						el.classList.add('chmp-inactive');
					});

					const newUserSection = document.getElementById('chmp-new-user');
					if (newUserSection) {
						newUserSection.classList.remove('chmp-inactive');
						newUserSection.classList.add('chmp-active');
					}
				}

				if (fetchListsButton.tagName === 'INPUT') fetchListsButton.value = 'Synced ✓';
				else fetchListsButton.textContent = 'Synced ✓';

				setTimeout(() => {
					if (fetchListsButton.tagName === 'INPUT') fetchListsButton.value = originalText;
					else fetchListsButton.textContent = originalText;
					fetchListsButton.disabled = false;
				}, 1000);

			} catch (error) {
				if (fetchListsButton.tagName === 'INPUT') fetchListsButton.value = originalText;
				else fetchListsButton.textContent = originalText;
				fetchListsButton.disabled = false;
				alert(chimpmaticLite.i18n.error);
			}
		});
	}

	// Auto-fetch on paste or typing
	const apiKeyInput = document.getElementById('cmatic-api');
	if (apiKeyInput && fetchListsButton) {
		function isValidApiKey(key) {
			if (key.length !== 36 || key.charAt(32) !== '-') return false;
			if (!/^[a-f0-9]{32}$/i.test(key.substring(0, 32))) return false;
			const dc = key.substring(33).toLowerCase();
			const validDCs = ['us1','us2','us3','us4','us5','us6','us7','us8','us9','us10','us11','us12','us13','us14','us15','us16','us17','us18','us19','us20','us21'];
			return validDCs.includes(dc);
		}

		function debounce(func, wait) {
			let timeout;
			return function(...args) {
				clearTimeout(timeout);
				timeout = setTimeout(() => func.apply(this, args), wait);
			};
		}

		apiKeyInput.addEventListener('paste', function() {
			setTimeout(() => {
				if (isValidApiKey(apiKeyInput.value.trim())) fetchListsButton.click();
			}, 50);
		});

		apiKeyInput.addEventListener('input', function() {
			updateLiteBadgeStatus('neutral');
		});

		apiKeyInput.addEventListener('input', debounce(function() {
			const apiKey = apiKeyInput.value.trim();
			if (isValidApiKey(apiKey)) {
				fetchListsButton.click();
			} else if (apiKey === '') {
				const formId = getFormId();
				if (formId) {
					fetch(`${chimpmaticLite.restUrl}settings/reset`, {
						method: 'POST',
						headers: {
							'Content-Type': 'application/json',
							'X-WP-Nonce': chimpmaticLite.restNonce
						},
						body: JSON.stringify({ form_id: formId })
					})
					.then(response => response.json())
					.then(() => {
						const selectElement = document.getElementById('wpcf7-mailchimp-list');
						if (selectElement) selectElement.innerHTML = '';
						const label = document.getElementById('cmatic-audiences-label');
						if (label) label.textContent = 'Mailchimp Audiences';
						const fieldsContainer = document.getElementById('cmatic-fields');
						if (fieldsContainer) fieldsContainer.innerHTML = '';
						updateLiteBadgeStatus('neutral');

						document.querySelectorAll('.chmp-active').forEach(el => {
							el.classList.remove('chmp-active');
							el.classList.add('chmp-inactive');
						});

						const newUserSection = document.getElementById('chmp-new-user');
						if (newUserSection) {
							newUserSection.classList.remove('chmp-inactive');
							newUserSection.classList.add('chmp-active');
						}
					});
				}
			}
		}, 500));
	}

	// Toggle Auto-Save
	function initToggleAutoSave() {
		const toggles = document.querySelectorAll('.cmatic-toggle input[data-field]');
		if (toggles.length === 0) return;

		toggles.forEach(function(toggle) {
			toggle.addEventListener('change', async function() {
				const field = this.dataset.field;
				const enabled = this.checked;
				const wrapper = this.closest('.cmatic-toggle');

				if (wrapper) wrapper.classList.add('is-saving');

				try {
					const response = await fetch(chimpmaticLite.restUrl + 'settings/toggle', {
						method: 'POST',
						headers: {
							'Content-Type': 'application/json',
							'X-WP-Nonce': chimpmaticLite.restNonce
						},
						body: JSON.stringify({ field, enabled })
					});

					const data = await response.json();
					if (wrapper) wrapper.classList.remove('is-saving');
					if (!data.success) this.checked = !enabled;
				} catch (error) {
					if (wrapper) wrapper.classList.remove('is-saving');
					this.checked = !enabled;
				}
			});
		});
	}

	initToggleAutoSave();

	// Debug Log Button
	const debugLogButton = document.querySelector('.cme-trigger-log');
	const proLogPanel = document.getElementById('log-dev');
	if (debugLogButton && !proLogPanel) {
		debugLogButton.addEventListener('click', async function(event) {
			event.preventDefault();

			const logPanelContainer = document.getElementById('eventlog-sys');
			const logPanel = document.getElementById('log_panel');
			const advancedSettings = document.querySelector('.vc-advanced-settings');
			const advancedToggleButton = document.querySelector('.vc-view-advanced');

			if (!logPanelContainer || !logPanel) return;

			const isLogVisible = window.getComputedStyle(logPanelContainer).display !== 'none';

			if (isLogVisible) {
				logPanelContainer.style.transition = 'opacity 0.5s ease-out';
				logPanelContainer.style.opacity = '0';

				setTimeout(() => {
					logPanelContainer.style.display = 'none';
					logPanelContainer.style.removeProperty('opacity');
					logPanelContainer.style.removeProperty('transition');
				}, 500);

				this.textContent = 'View Debug Logs';
			} else {
				if (advancedSettings) {
					const isAdvancedVisible = window.getComputedStyle(advancedSettings).display !== 'none';
					if (isAdvancedVisible) {
						advancedSettings.style.transition = 'opacity 0.5s ease-out';
						advancedSettings.style.opacity = '0';

						setTimeout(() => {
							advancedSettings.style.display = 'none';
							advancedSettings.style.removeProperty('opacity');
							advancedSettings.style.removeProperty('transition');
						}, 500);

						if (advancedToggleButton) advancedToggleButton.textContent = 'Show Advanced Settings';
					}
				}

				logPanel.textContent = chimpmaticLite.i18n.loading;
				logPanelContainer.style.opacity = '0';
				logPanelContainer.style.display = 'block';
				logPanelContainer.style.transition = 'opacity 0.5s ease-in';

				setTimeout(() => { logPanelContainer.style.opacity = '1'; }, 50);
				this.textContent = 'Hide Debug Logs';

				try {
					const data = await getDebugLog();
					logPanel.textContent = data.success ? data.content : 'Error: ' + (data.message || 'Unknown error');
				} catch (error) {
					logPanel.textContent = chimpmaticLite.i18n.error;
				}
			}
		});
	}

	// Advanced Settings Toggle
	const advancedToggleButton = document.querySelector('.vc-view-advanced');
	if (advancedToggleButton) {
		advancedToggleButton.addEventListener('click', function(event) {
			event.preventDefault();

			const advancedSettings = document.querySelector('.vc-advanced-settings');
			const logPanelContainer = document.getElementById('eventlog-sys');
			const debugLogBtn = document.querySelector('.cme-trigger-log');

			if (!advancedSettings) return;

			const isVisible = window.getComputedStyle(advancedSettings).display !== 'none';

			if (isVisible) {
				advancedSettings.style.transition = 'opacity 0.5s ease-out';
				advancedSettings.style.opacity = '0';

				setTimeout(() => {
					advancedSettings.style.display = 'none';
					advancedSettings.style.removeProperty('opacity');
					advancedSettings.style.removeProperty('transition');
				}, 500);

				this.textContent = 'Show Advanced Settings';
			} else {
				if (logPanelContainer) {
					const isLogVisible = window.getComputedStyle(logPanelContainer).display !== 'none';
					if (isLogVisible) {
						logPanelContainer.style.transition = 'opacity 0.5s ease-out';
						logPanelContainer.style.opacity = '0';

						setTimeout(() => {
							logPanelContainer.style.display = 'none';
							logPanelContainer.style.removeProperty('opacity');
							logPanelContainer.style.removeProperty('transition');
						}, 500);

						if (debugLogBtn) debugLogBtn.textContent = 'View Debug Logs';
					}
				}

				advancedSettings.style.opacity = '0';
				advancedSettings.style.display = 'block';
				advancedSettings.style.transition = 'opacity 0.5s ease-in';

				setTimeout(() => { advancedSettings.style.opacity = '1'; }, 50);
				this.textContent = 'Hide Advanced Settings';
			}
		});
	}

	// Clear Debug Logs Button
	const clearLogsButton = document.querySelector('.vc-clear-logs');
	if (clearLogsButton) {
		clearLogsButton.addEventListener('click', async function(event) {
			event.preventDefault();

			const logPanel = document.getElementById('log_panel');
			const originalText = this.textContent;

			this.disabled = true;
			this.textContent = 'Clearing Logs...';

			try {
				const data = await clearDebugLog();

				if (data.success && data.cleared) {
					this.textContent = 'Cleared';
					if (logPanel) logPanel.textContent = 'Debug log cleared.';
				} else {
					this.textContent = 'Cleared';
					if (logPanel) logPanel.textContent = data.message || 'Debug log was already empty.';
				}

				setTimeout(() => {
					this.textContent = 'Clear Logs';
					this.disabled = false;
				}, 2000);
			} catch (error) {
				this.textContent = 'Clearing Log Error';
				setTimeout(() => {
					this.textContent = 'Clear Logs';
					this.disabled = false;
				}, 3000);
			}
		});
	}

	// Relocate Promotional Banner
	function relocatePromotionalBanner() {
		const moveElement = document.querySelector('.mce-move');
		const submitDiv = document.getElementById('submitdiv');
		const postboxContainer = document.querySelector('.postbox-container');

		if (!moveElement || !submitDiv || !postboxContainer) return;

		if (submitDiv.nextSibling) postboxContainer.insertBefore(moveElement, submitDiv.nextSibling);
		else postboxContainer.appendChild(moveElement);

		moveElement.style.opacity = '0';
		moveElement.style.display = 'block';
		moveElement.style.transition = 'opacity 0.5s ease-in';

		setTimeout(() => { moveElement.style.opacity = '1'; }, 50);
	}

	relocatePromotionalBanner();

	// Fetch Fields for Selected List
	async function fetchFieldsForSelectedList() {
		if (isProFieldPanelActive) return;

		const listDropdown = document.getElementById('wpcf7-mailchimp-list');
		const fetchFieldsButton = document.getElementById('mce_fetch_fields');
		const formId = getFormId();

		if (!listDropdown || !listDropdown.value || !formId) return;

		const listId = listDropdown.value;
		const originalText = fetchFieldsButton ? (fetchFieldsButton.value || fetchFieldsButton.textContent) : 'Sync Fields';

		if (fetchFieldsButton) {
			fetchFieldsButton.disabled = true;
			if (fetchFieldsButton.tagName === 'INPUT') fetchFieldsButton.value = 'Syncing Fields...';
			else fetchFieldsButton.textContent = 'Syncing Fields...';
		}

		try {
			const response = await fetch(`${chimpmaticLite.restUrl}merge-fields`, {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
					'X-WP-Nonce': chimpmaticLite.restNonce
				},
				body: JSON.stringify({ form_id: formId, list_id: listId })
			});

			const data = await response.json();

			if (data.success && data.merge_fields) {
				updateFieldLabels(data.merge_fields);

				if (fetchFieldsButton) {
					if (fetchFieldsButton.tagName === 'INPUT') fetchFieldsButton.value = 'Synced ✓';
					else fetchFieldsButton.textContent = 'Synced ✓';

					setTimeout(() => {
						if (fetchFieldsButton.tagName === 'INPUT') fetchFieldsButton.value = originalText;
						else fetchFieldsButton.textContent = originalText;
						fetchFieldsButton.disabled = false;
					}, 1000);
				}
			} else {
				alert('Failed to load fields. Please try again.');
				if (fetchFieldsButton) {
					if (fetchFieldsButton.tagName === 'INPUT') fetchFieldsButton.value = originalText;
					else fetchFieldsButton.textContent = originalText;
					fetchFieldsButton.disabled = false;
				}
			}
		} catch (error) {
			alert('Error loading fields. Check console for details.');
			if (fetchFieldsButton) {
				if (fetchFieldsButton.tagName === 'INPUT') fetchFieldsButton.value = originalText;
				else fetchFieldsButton.textContent = originalText;
				fetchFieldsButton.disabled = false;
			}
		}
	}

	function attachFetchFieldsListeners() {
		const listDropdown = document.getElementById('wpcf7-mailchimp-list');
		if (listDropdown) {
			listDropdown.removeEventListener('change', handleListChange);
			listDropdown.addEventListener('change', handleListChange);
		}

		const fetchFieldsButton = document.getElementById('mce_fetch_fields');
		if (fetchFieldsButton) {
			fetchFieldsButton.removeEventListener('click', handleFetchFieldsClick);
			fetchFieldsButton.addEventListener('click', handleFetchFieldsClick);
		}
	}

	function handleListChange(e) {
		const selectedList = e.target.value;
		const fetchFieldsButton = document.getElementById('mce_fetch_fields');

		if (isProFieldPanelActive) return;

		if (selectedList) {
			if (fetchFieldsButton) fetchFieldsButton.disabled = false;

			for (let i = 3; i <= 8; i++) {
				const dropdown = document.getElementById(`wpcf7-mailchimp-field${i}`);
				if (dropdown) dropdown.value = ' ';
			}

			fetchFieldsForSelectedList();
		} else {
			if (fetchFieldsButton) fetchFieldsButton.disabled = true;
		}
	}

	async function handleFetchFieldsClick(event) {
		if (isProFieldPanelActive) return;
		event.preventDefault();
		await fetchFieldsForSelectedList();
	}

	attachFetchFieldsListeners();

	// Auto-select first audience on page load
	const initialListDropdown = document.getElementById('wpcf7-mailchimp-list');
	const initialFetchButton = document.getElementById('mce_fetch_fields');
	if (initialListDropdown && initialListDropdown.options.length > 0) {
		if (!initialListDropdown.value || initialListDropdown.value === '' || initialListDropdown.value === ' ') {
			initialListDropdown.value = initialListDropdown.options[0].value;
			if (initialFetchButton) initialFetchButton.disabled = false;
		} else {
			if (initialFetchButton && initialFetchButton.disabled) initialFetchButton.disabled = false;
		}
	}

	// Load saved merge fields on page load
	if (chimpmaticLite.mergeFields && chimpmaticLite.mergeFields.length > 0) {
		updateFieldLabels(chimpmaticLite.mergeFields);
	}

	// License Reset Button
	function initLicenseResetButton() {
		const button = document.getElementById('cmatic-license-reset-btn');
		const messageDiv = document.getElementById('cmatic-license-reset-message');

		if (!button || !messageDiv) return;

		button.addEventListener('click', async function(e) {
			e.preventDefault();

			button.disabled = true;
			button.textContent = 'Resetting...';
			messageDiv.innerHTML = '';

			try {
				const response = await fetch(chimpmaticLite.licenseResetUrl, {
					method: 'POST',
					headers: {
						'Content-Type': 'application/json',
						'X-WP-Nonce': chimpmaticLite.nonce
					},
					credentials: 'same-origin'
				});

				const data = await response.json();

				if (data.success) {
					button.textContent = 'Done Resetting';
					messageDiv.innerHTML = '<span style="color: #46b450;">✓ ' + escapeHtml(data.message) + '</span><br>' +
						'<small style="color: #666;">Deleted ' + data.deleted_counts.options + ' options and ' +
						data.deleted_counts.transients + ' transients</small>';

					setTimeout(function() {
						button.textContent = 'Reset License Data';
						button.disabled = false;
						messageDiv.innerHTML = '';
					}, 3000);
				} else {
					button.textContent = 'Reset License Data';
					button.disabled = false;
					messageDiv.innerHTML = '<span style="color: #dc3232;">✗ Error: ' +
						escapeHtml(data.message || 'Unknown error occurred') + '</span>';

					setTimeout(function() { messageDiv.innerHTML = ''; }, 5000);
				}
			} catch (error) {
				button.textContent = 'Reset License Data';
				button.disabled = false;
				messageDiv.innerHTML = '<span style="color: #dc3232;">✗ Network error: ' +
					escapeHtml(error.message) + '</span>';

				setTimeout(function() { messageDiv.innerHTML = ''; }, 5000);
			}
		});
	}

	function escapeHtml(text) {
		const div = document.createElement('div');
		div.textContent = text;
		return div.innerHTML;
	}

	initLicenseResetButton();
});

// API Key Eye Toggle
document.addEventListener('DOMContentLoaded', function() {
	const eye = document.querySelector('.cmatic-eye');
	const input = document.getElementById('cmatic-api');
	if (!eye || !input) return;

	eye.addEventListener('click', function(e) {
		e.preventDefault();
		const icon = this.querySelector('.dashicons');
		const isMasked = input.dataset.isMasked === '1';

		if (isMasked) {
			input.value = input.dataset.realKey;
			input.dataset.isMasked = '0';
			icon.classList.remove('dashicons-visibility');
			icon.classList.add('dashicons-hidden');
		} else {
			input.value = input.dataset.maskedKey;
			input.dataset.isMasked = '1';
			icon.classList.remove('dashicons-hidden');
			icon.classList.add('dashicons-visibility');
		}
	});

	const form = input.closest('form');
	if (form) {
		form.addEventListener('submit', function() {
			const isMasked = input.dataset.isMasked === '1';
			if (isMasked && input.dataset.realKey) {
				input.value = input.dataset.realKey;
			}
		});
	}
});
