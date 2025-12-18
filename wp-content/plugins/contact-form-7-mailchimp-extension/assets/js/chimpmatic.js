/**
 * ChimpMatic - Admin JavaScript
 *
 * @package ChimpMatic_Lite
 */

function getFormId() {
    const dataContainer = document.getElementById('cmatic_data');
    if (dataContainer && dataContainer.dataset.formId) {
        return parseInt(dataContainer.dataset.formId, 10) || 0;
    }
    return 0;
}

function getApiValid() {
    const dataContainer = document.getElementById('cmatic_data');
    if (dataContainer && dataContainer.dataset.apiValid) {
        return dataContainer.dataset.apiValid;
    }
    return '0';
}

function getApiKey() {
    const apiInput = document.getElementById('cmatic-api');
    if (!apiInput) return '';
    const isMasked = apiInput.dataset.isMasked === '1';
    return (isMasked && apiInput.dataset.realKey)
        ? apiInput.dataset.realKey
        : apiInput.value;
}

function setApiValid(value) {
    const dataContainer = document.getElementById('cmatic_data');
    if (dataContainer) {
        dataContainer.dataset.apiValid = value ? '1' : '0';
    }
}

function getRestUrl() {
    if (typeof wpApiSettings !== 'undefined' && wpApiSettings.root) {
        return wpApiSettings.root + 'chimpmatic/v1/';
    }
    return '/wp-json/chimpmatic/v1/';
}

const REST_ENDPOINTS = {
    SETTINGS_SAVE: 'settings/save',
    SETTINGS_CONFIG: 'settings/config',
    AUDIENCES: 'mailchimp/audiences',
    FIELDS: 'mailchimp/fields',
    GROUPS: 'mailchimp/groups',
    INTERESTS: 'mailchimp/interests',
    EXPORT_USERS: 'export/users',
    LOGS_READ: 'logs/read',
    NOTICES_DISMISS: 'notices/dismiss',
    TELEMETRY_TOGGLE: 'telemetry/toggle'
};

const actionToEndpoint = {
    'wpcf7_chm_savetool': 'settings/save',
    'wpcf7_chm_savetool_cfg': 'settings/config',
    'wpcf7_chm_loadlistas': 'mailchimp/audiences',
    'wpcf7_chm_loadcampos': 'mailchimp/fields',
    'wpcf7_chm_loadgrupos': 'mailchimp/groups',
    'wpcf7_chm_get_interest': 'mailchimp/interests',
    'wpcf7_chm_exporuser': 'export/users',
    'wpcf7_chm_read_log': 'logs/read'
};

async function chmRequest(actionOrEndpoint, data = {}) {
    const endpoint = actionToEndpoint[actionOrEndpoint] || actionOrEndpoint;
    return await chmRestRequest(endpoint, data);
}

async function chmRestRequest(endpoint, data = {}) {
    const url = getRestUrl() + endpoint;

    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-WP-Nonce': wpApiSettings?.nonce || ''
            },
            body: JSON.stringify(data),
            credentials: 'same-origin'
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const result = await response.json();
        return result.html || result.data || '';
    } catch (error) {
        console.error('[Chimpmatic] Error:', error);
        throw error;
    }
}

// Save Tool Configuration
document.addEventListener('click', function(event) {
    if (event.target && event.target.id === 'chm_submitme') {
        event.preventDefault();

        const data = {
            tool_key: document.getElementById('wpcf7-mailchimp-tool_key')?.value || '',
            chm_idformxx: getFormId(),
            uemail: document.getElementById('wpcf7-mailchimp-uemail')?.value || '',
            prod_id: document.getElementById('wpcf7-mailchimp-prod-id')?.value || ''
        };

        chmRequest('wpcf7_chm_savetool', data)
            .then(response => {
                const panel = document.getElementById('chm_panel_principal');
                if (panel) panel.innerHTML = response;
            })
            .catch(error => {
                alert('Error: ' + error.message);
            });
    }
});

// Save Tool Config
document.addEventListener('click', function(event) {
    if (event.target && event.target.id === 'chm_submitme_cfg') {
        event.preventDefault();

        const data = {
            tool_key: document.getElementById('wpcf7-mailchimp-tool_key')?.value || '',
            uemail: document.getElementById('wpcf7-mailchimp-uemail')?.value || '',
            prod_id: document.getElementById('wpcf7-mailchimp-prod-id')?.value || ''
        };

        chmRequest('wpcf7_chm_savetool_cfg', data)
            .then(response => {
                const liveElements = document.querySelectorAll('.chimp-live');
                liveElements.forEach(el => el.innerHTML = response);
            })
            .catch(error => {
                alert('Error: ' + error.message);
            });
    }
});

// Connect and Fetch Your Audiences (Load Lists)
document.addEventListener('click', function(event) {
    if (event.target && event.target.id === 'chm_activalist') {
        event.preventDefault();

        const button = event.target;
        if (button.disabled) return;

        const panel = button.closest('.cmatic-field-group') || button.closest('.mce-custom-fields');
        let apiKeyElement = panel ? panel.querySelector('#cmatic-api') : null;
        if (!apiKeyElement) {
            apiKeyElement = document.getElementById('cmatic-api');
        }

        const apiKey = apiKeyElement?.value || '';
        if (!apiKey || apiKey.trim() === '') {
            alert('Please enter a MailChimp API Key first.');
            return;
        }

        const data = {
            tool_key: document.getElementById('wpcf7-mailchimp-tool_key')?.value || '',
            chm_idformxx: getFormId(),
            chimpapi: apiKey
        };

        const originalText = button.value;
        button.value = 'Syncing...';
        button.disabled = true;

        chmRequest('wpcf7_chm_loadlistas', data)
            .then(response => {
                const listPanel = document.getElementById('chm_panel_listamail');
                if (listPanel) {
                    listPanel.innerHTML = response;
                }

                const valor = getApiValid();
                let attrclass = '';
                let chm_valid = '';

                if (valor === '1') {
                    attrclass = 'spt-response-out spt-valid';
                    chm_valid = '<h3 class="title">Chimpmatic<span><span class="chmm valid">API Connected</span></span></h3>';

                    button.value = 'Synced';
                    button.disabled = false;
                    setTimeout(() => {
                        button.value = 'Connected';
                        const fieldsBtn = document.getElementById('chm_selgetcampos');
                        if (fieldsBtn && !fieldsBtn.disabled) {
                            fieldsBtn.click();
                        }
                    }, 800);
                } else {
                    attrclass = 'spt-response-out';
                    chm_valid = '<h3 class="title">Chimpmatic<span><span class="chmm invalid">API Inactive</span></span></h3>';

                    button.value = originalText;
                    button.disabled = false;

                    const configPanel = document.getElementById('chm_panel_configcampos');
                    if (configPanel) {
                        configPanel.innerHTML = '<span> </span>';
                    }
                }

                if (listPanel) {
                    listPanel.className = attrclass;
                }

                const validPanel = document.getElementById('chm_apivalid');
                if (validPanel) {
                    validPanel.innerHTML = chm_valid;
                }
            })
            .catch(error => {
                button.value = originalText;
                button.disabled = false;
                alert('Error loading audiences: ' + error.message);
            });
    }
});

// Auto-connect on paste
document.addEventListener('paste', function(event) {
    const apiInput = document.getElementById('cmatic-api');
    if (event.target !== apiInput) return;

    setTimeout(function() {
        const apiKey = apiInput.value.trim();
        if (apiKey && apiKey.length >= 30 && apiKey.includes('-')) {
            const connectBtn = document.getElementById('chm_activalist');
            if (connectBtn && !connectBtn.disabled) {
                connectBtn.click();
            }
        }
    }, 100);
});

// Auto-refresh fields when audience dropdown changes
document.addEventListener('change', function(event) {
    if (event.target && event.target.id === 'wpcf7-mailchimp-list') {
        const fieldsBtn = document.getElementById('chm_selgetcampos') || document.getElementById('mce_fetch_fields');
        if (fieldsBtn && !fieldsBtn.disabled) {
            fieldsBtn.click();
        }
    }
});

// Fetch Your Fields and Groups
document.addEventListener('click', function(event) {
    if (event.target && (event.target.id === 'chm_selgetcampos' || event.target.id === 'mce_fetch_fields')) {
        event.preventDefault();

        const button = event.target;
        if (button.disabled) return;

        const data = {
            tool_key: document.getElementById('wpcf7-mailchimp-tool_key')?.value || '',
            chm_idformxx: getFormId(),
            chm_listid: document.getElementById('wpcf7-mailchimp-list')?.value || '',
            chimpapi: getApiKey()
        };

        const isInputButton = button.tagName === 'INPUT';
        const originalText = isInputButton ? button.value : button.textContent;
        if (isInputButton) {
            button.value = 'Syncing...';
        } else {
            button.textContent = 'Syncing...';
        }
        button.disabled = true;

        chmRequest('wpcf7_chm_loadcampos', data)
            .then(response => {
                const genPanel = document.getElementById('chm_panel_gencamposygrupos');

                if (genPanel) {
                    genPanel.innerHTML = response;
                    genPanel.className = 'spt-response-out';

                    const listPanel = document.getElementById('chm_panel_listamail');
                    const attrclass = listPanel ? listPanel.className : '';

                    if (attrclass === 'spt-response-out') {
                        genPanel.className = 'spt-response-out';
                    } else {
                        genPanel.className = 'spt-response-out spt-valid';
                    }

                    setTimeout(function() {
                        if (typeof applyFuzzyMatchingPro === 'function') {
                            applyFuzzyMatchingPro();
                        }
                    }, 100);
                }

                if (isInputButton) {
                    button.value = 'Synced!';
                } else {
                    button.textContent = 'Synced!';
                }
                setTimeout(() => {
                    if (isInputButton) {
                        button.value = originalText;
                    } else {
                        button.textContent = originalText;
                    }
                    button.disabled = false;
                }, 800);
            })
            .catch(error => {
                if (isInputButton) {
                    button.value = originalText;
                } else {
                    button.textContent = originalText;
                }
                button.disabled = false;
                alert('Error: ' + error.message);
            });
    }
});

// Load Groups
document.addEventListener('click', function(event) {
    if (event.target && event.target.id === 'chm_activagroups') {
        event.preventDefault();

        const data = {
            tool_key: document.getElementById('wpcf7-mailchimp-tool_key')?.value || '',
            chm_idformxx: getFormId(),
            chm_listid: document.getElementById('wpcf7-mailchimp-list')?.value || '',
            chimpapi: getApiKey()
        };

        chmRequest('wpcf7_chm_loadgrupos', data)
            .then(response => {
                const groupPanel = document.getElementById('chm_panel_listgroup');
                if (groupPanel) {
                    groupPanel.innerHTML = response;
                    groupPanel.className = 'spt-response-out';

                    const listPanel = document.getElementById('chm_panel_listamail');
                    const attrclass = listPanel ? listPanel.className : '';

                    if (attrclass === 'spt-response-out') {
                        groupPanel.className = 'spt-response-out';
                    } else {
                        groupPanel.className = 'spt-response-out spt-valid';
                    }
                }
            })
            .catch(error => {
                alert('Error: ' + error.message);
            });
    }
});

// Export Users
document.addEventListener('click', function(event) {
    if (event.target && event.target.id === 'chm_userexport') {
        event.preventDefault();

        const valuesChecked = [];
        let icont = 1;

        document.querySelectorAll("input[type='checkbox'][name='usercheck']:checked").forEach(checkbox => {
            const idListInput = document.getElementById(`wpcf7-mailchimp-idlistexport${icont}`);
            valuesChecked.push([
                checkbox.value,
                idListInput ? idListInput.value : ''
            ]);
            icont++;
        });

        const data = {
            tool_key: document.getElementById('wpcf7-mailchimp-tool_key')?.value || '',
            chm_idformxx: getFormId(),
            chimpapi: getApiKey(),
            cadseluser: valuesChecked
        };

        chmRequest('wpcf7_chm_exporuser', data)
            .then(response => {
                const exportPanel = document.getElementById('chm_panel_exporuser');
                if (exportPanel) {
                    exportPanel.innerHTML = response;
                }
            })
            .catch(error => {
                alert('Error: ' + error.message);
            });
    }
});

// Get Interest (Groups - Arbitrary)
document.addEventListener('change', function(event) {
    if (event.target && event.target.classList.contains('chimp-gg-arbirary')) {
        event.preventDefault();

        const itag = event.target.getAttribute('data-tag');
        const xchk = event.target.checked ? 1 : 0;
        const ggKeyInput = document.getElementById(`wpcf7-mailchimp-ggCustomKey${itag}`);

        const data = {
            valcheck: xchk,
            chm_idformxx: getFormId(),
            chm_listid: document.getElementById('wpcf7-mailchimp-list')?.value || '',
            chimpapi: getApiKey(),
            indtag: itag,
            ggid: ggKeyInput ? ggKeyInput.value : ''
        };

        chmRequest('wpcf7_chm_get_interest', data)
            .then(response => {
                const selectElement = document.getElementById(`gg-select${itag}`);
                if (selectElement) {
                    selectElement.innerHTML = response;
                }
            })
            .catch(error => {
                alert('Error loading interests: ' + error.message);
            });
    }
});

function togglePanel(panelSelector, buttonElement, showText, hideText) {
    const panel = typeof panelSelector === 'string' ?
        (panelSelector.startsWith('.') ? document.querySelector(panelSelector) : document.getElementById(panelSelector)) :
        panelSelector;

    if (panel) {
        const isHidden = panel.style.display === 'none' || !panel.style.display || window.getComputedStyle(panel).display === 'none';
        panel.style.display = isHidden ? 'block' : 'none';

        if (buttonElement && showText && hideText) {
            buttonElement.textContent = isHidden ? hideText : showText;
        }
    }
}

// Toggle Advanced Settings
document.addEventListener('click', function(event) {
    if (event.target && event.target.classList.contains('mce-trigger')) {
        event.preventDefault();
        togglePanel('.mce-container.mce-support', event.target, 'Show Advanced Settings', 'Hide Advanced Settings');
    }
});

// Toggle Export WP Users
document.addEventListener('click', function(event) {
    if (event.target && event.target.classList.contains('cme-trigger-exp')) {
        event.preventDefault();
        togglePanel('mce-export', event.target, 'Export WP Users', 'Hide Export');
    }
});

// Toggle System Information
document.addEventListener('click', function(event) {
    if (event.target && event.target.classList.contains('cme-trigger-sys')) {
        event.preventDefault();
        togglePanel('toggle-sys', event.target, 'Get System Information', 'Hide System Info');
    }
});

// Toggle Debug Logger
document.addEventListener('click', function(event) {
    if (event.target && event.target.classList.contains('cme-trigger-log')) {
        event.preventDefault();
        togglePanel('log-dev', event.target, 'View Debug Logger', 'Hide Debug Logger');
    }
});

// On page load, ensure all panels are hidden
document.addEventListener('DOMContentLoaded', function() {
    const panels = [
        document.querySelector('.mce-container.mce-support'),
        document.getElementById('mce-export'),
        document.getElementById('toggle-sys'),
        document.getElementById('log-dev')
    ];

    panels.forEach(panel => {
        if (panel) {
            panel.style.display = 'none';
        }
    });

    const advBtn = document.querySelector('.mce-trigger');
    if (advBtn) advBtn.textContent = 'Show Advanced Settings';

    const expBtn = document.querySelector('.cme-trigger-exp');
    if (expBtn) expBtn.textContent = 'Export WP Users';

    const sysBtn = document.querySelector('.cme-trigger-sys');
    if (sysBtn) sysBtn.textContent = 'Get System Information';

    const logBtn = document.querySelector('.cme-trigger-log');
    if (logBtn) logBtn.textContent = 'View Debug Logger';

    const connectBtn = document.getElementById('chm_activalist');
    const isApiValid = getApiValid() === '1';

    if (connectBtn && isApiValid && connectBtn.value !== 'Connected') {
        connectBtn.value = 'Connected';
    }
});

// Handle log file selection
document.addEventListener('change', function(event) {
    if (event.target && event.target.id === 'chm-log-selector') {
        const logFile = event.target.value;
        const contentDiv = document.getElementById('chm-log-content');

        if (!logFile || !contentDiv) {
            if (contentDiv) {
                contentDiv.innerHTML = '<p>Select a log file above.</p>';
            }
            return;
        }

        contentDiv.innerHTML = '<p>Loading log file...</p>';

        const data = {
            log_file: logFile,
            chm_idformxx: getFormId()
        };

        const restUrl = (typeof wpApiSettings !== 'undefined' && wpApiSettings.root) ?
            wpApiSettings.root + 'chimpmatic/v1/logs/read' :
            '/wp-json/chimpmatic/v1/logs/read';

        fetch(restUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-WP-Nonce': wpApiSettings?.nonce || ''
            },
            body: JSON.stringify(data),
            credentials: 'same-origin'
        })
        .then(response => {
            if (!response.ok) {
                return response.text().then(text => {
                    try {
                        const json = JSON.parse(text);
                        throw new Error(json.message || 'HTTP error! status: ' + response.status);
                    } catch (e) {
                        throw new Error(text || 'HTTP error! status: ' + response.status);
                    }
                });
            }
            return response.text();
        })
        .then(text => {
            try {
                const json = JSON.parse(text);
                const content = json.data || json;
                if (content && typeof content === 'string' && content.trim()) {
                    contentDiv.innerHTML = '<pre style="background: #f5f5f5; padding: 15px; border: 1px solid #ddd; border-radius: 4px; max-height: 600px; overflow-y: auto; white-space: pre-wrap; word-wrap: break-word; font-family: monospace; font-size: 12px;">' +
                        escapeHtml(content) +
                        '</pre>';
                } else {
                    contentDiv.innerHTML = '<p style="color: #d63638;">Log file is empty.</p>';
                }
            } catch (e) {
                if (text && text.trim()) {
                    contentDiv.innerHTML = '<pre style="background: #f5f5f5; padding: 15px; border: 1px solid #ddd; border-radius: 4px; max-height: 600px; overflow-y: auto; white-space: pre-wrap; word-wrap: break-word; font-family: monospace; font-size: 12px;">' +
                        escapeHtml(text) +
                        '</pre>';
                } else {
                    contentDiv.innerHTML = '<p style="color: #d63638;">Log file is empty.</p>';
                }
            }
        })
        .catch(error => {
            contentDiv.innerHTML = '<p style="color: #d63638;">Error loading log file: ' + escapeHtml(error.message) + '</p>';
        });
    }
});

// Handle delete logs button
document.addEventListener('click', function(event) {
    if (event.target && event.target.id === 'chm-delete-logs-btn') {
        const button = event.target;
        const originalText = button.textContent;

        button.textContent = 'Deleting Logs...';
        button.disabled = true;

        const restUrl = (typeof wpApiSettings !== 'undefined' && wpApiSettings.root) ?
            wpApiSettings.root + 'chimpmatic/v1/logs/delete' :
            '/wp-json/chimpmatic/v1/logs/delete';

        fetch(restUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-WP-Nonce': wpApiSettings?.nonce || ''
            },
            credentials: 'same-origin'
        })
        .then(response => response.json())
        .then(data => {
            button.textContent = 'Logs Deleted';

            const selector = document.getElementById('chm-log-selector');
            const contentDiv = document.getElementById('chm-log-content');

            if (selector) {
                selector.innerHTML = '<option value="">-- Select Log File --</option>';
                selector.value = '';
            }

            if (contentDiv) {
                contentDiv.innerHTML = '<p>All log files deleted. ' + (data.message || '') + '</p>';
            }

            setTimeout(function() {
                button.textContent = originalText;
                button.disabled = false;
            }, 2000);
        })
        .catch(error => {
            button.textContent = 'Delete Failed';
            setTimeout(function() {
                button.textContent = originalText;
                button.disabled = false;
            }, 2000);
        });
    }
});

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function findBestMatchPro(mergeTag, fieldName, cf7Tags) {
    if (!mergeTag || !cf7Tags || cf7Tags.length === 0) return null;

    const normalize = (str) => String(str).toLowerCase().replace(/[^a-z0-9]/g, '');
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
                const match = cf7Tags.find(tag => {
                    const tagName = normalize(tag.name || tag);
                    return tagName.includes(cf7Keyword);
                });
                if (match) {
                    return match.name || match;
                }
            }
        }
    }

    for (const tag of cf7Tags) {
        const tagName = normalize(tag.name || tag);

        if (normalizedTag.includes(tagName) || tagName.includes(normalizedTag)) {
            return tag.name || tag;
        }

        if (normalizedName.includes(tagName) || tagName.includes(normalizedName)) {
            return tag.name || tag;
        }
    }

    return null;
}

function applyFuzzyMatchingPro() {
    const genPanel = document.getElementById('chm_panel_gencamposygrupos');
    const camposPanel = document.getElementById('chm_panel_camposforma');

    let fieldRows = document.querySelectorAll('#chm_panel_camposforma .mcee-container');

    if (fieldRows.length === 0) {
        fieldRows = document.querySelectorAll('#chm_panel_gencamposygrupos .mcee-container');
    }

    if (fieldRows.length === 0) {
        fieldRows = document.querySelectorAll('.mcee-container');
    }

    if (!fieldRows || fieldRows.length === 0) {
        return;
    }

    const cf7TagsSet = new Set();
    const allDropdowns = document.querySelectorAll('[id^="wpcf7-mailchimp-CustomValue"]');

    allDropdowns.forEach(dropdown => {
        Array.from(dropdown.options).forEach(option => {
            if (option.value && option.value.trim() !== '' && option.value !== ' ') {
                cf7TagsSet.add(option.value);
            }
        });
    });

    const cf7Tags = Array.from(cf7TagsSet).map(name => ({ name }));

    if (cf7Tags.length === 0) {
        return;
    }

    fieldRows.forEach((row, index) => {
        const keyInput = row.querySelector('[id^="wpcf7-mailchimp-CustomKey"]');
        const dropdown = row.querySelector('[id^="wpcf7-mailchimp-CustomValue"]');

        if (!keyInput || !dropdown) return;

        if (dropdown.value && dropdown.value.trim() !== '' && dropdown.value !== ' ') {
            return;
        }

        const dropdownOptions = [];
        Array.from(dropdown.options).forEach(option => {
            if (option.value && option.value.trim() !== '' && option.value !== ' ') {
                dropdownOptions.push({ name: option.value });
            }
        });

        if (dropdownOptions.length === 0) {
            return;
        }

        const mergeTag = keyInput.value;
        const label = row.querySelector('label');
        const fieldName = label ? label.textContent.split('*|')[0].trim() : mergeTag;

        const bestMatch = findBestMatchPro(mergeTag, fieldName, dropdownOptions);
        if (bestMatch) {
            dropdown.value = bestMatch;
        }
    });
}

// Tags Chip UI
(function() {
    document.addEventListener('change', function(e) {
        if (e.target.type !== 'checkbox') return;
        const chip = e.target.closest('.cmatic-tag-chip');
        if (!chip) return;

        chip.classList.toggle('selected', e.target.checked);
    });
})();

// License Activation Handler
document.addEventListener('DOMContentLoaded', function() {
    const activationForm = document.getElementById('chimpmatic-activation-form');
    const deactivateBtn = document.getElementById('chimpmatic-deactivate-btn');

    function showFeedback(message, type = 'info') {
        const feedbackDiv = document.getElementById('chimpmatic-license-feedback');
        const messageP = document.getElementById('chimpmatic-license-feedback-message');

        if (!feedbackDiv || !messageP) return;

        messageP.textContent = message;

        if (type === 'success') {
            feedbackDiv.style.backgroundColor = '#d4edda';
            feedbackDiv.style.borderColor = '#c3e6cb';
            feedbackDiv.style.color = '#155724';
            feedbackDiv.style.border = '1px solid #c3e6cb';
        } else if (type === 'error') {
            feedbackDiv.style.backgroundColor = '#f8d7da';
            feedbackDiv.style.borderColor = '#f5c6cb';
            feedbackDiv.style.color = '#721c24';
            feedbackDiv.style.border = '1px solid #f5c6cb';
        } else {
            feedbackDiv.style.backgroundColor = '#d1ecf1';
            feedbackDiv.style.borderColor = '#bee5eb';
            feedbackDiv.style.color = '#0c5460';
            feedbackDiv.style.border = '1px solid #bee5eb';
        }

        feedbackDiv.style.display = 'block';
    }

    function hideFeedback() {
        const feedbackDiv = document.getElementById('chimpmatic-license-feedback');
        if (feedbackDiv) {
            feedbackDiv.style.display = 'none';
        }
    }

    if (activationForm) {
        activationForm.addEventListener('submit', async function(e) {
            e.preventDefault();

            const licenseKey = document.getElementById('license_key').value.trim();
            const productId = document.getElementById('product_id').value.trim();
            const activateBtn = document.getElementById('chimpmatic-activate-btn');

            if (!licenseKey || !productId) {
                showFeedback('Please enter both license key and product ID', 'error');
                return;
            }

            activateBtn.disabled = true;
            activateBtn.textContent = 'Activating...';
            hideFeedback();

            try {
                showFeedback('Checking activation status...', 'info');
                await new Promise(resolve => setTimeout(resolve, 500));

                const restUrl = (typeof wpApiSettings !== 'undefined' && wpApiSettings.root) ?
                    wpApiSettings.root + 'chimpmatic/v1/license/activate' :
                    '/wp-json/chimpmatic/v1/license/activate';

                const response = await fetch(restUrl, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'X-WP-Nonce': wpApiSettings?.nonce || ''
                    },
                    body: JSON.stringify({
                        license_key: licenseKey,
                        product_id: productId
                    }),
                    credentials: 'same-origin'
                });

                const result = await response.json();

                if (result.success) {
                    if (result.was_deactivated) {
                        showFeedback('Site already activated... deactivating previous activation...', 'info');
                        await new Promise(resolve => setTimeout(resolve, 800));
                    }

                    showFeedback('Activating license...', 'info');
                    await new Promise(resolve => setTimeout(resolve, 500));

                    showFeedback('Success! License activated.', 'success');
                    await new Promise(resolve => setTimeout(resolve, 1000));

                    window.location.reload();
                } else {
                    showFeedback(result.message || 'Activation failed', 'error');
                    activateBtn.disabled = false;
                    activateBtn.textContent = 'Activate License';
                }
            } catch (error) {
                showFeedback('Error: ' + error.message, 'error');
                activateBtn.disabled = false;
                activateBtn.textContent = 'Activate License';
            }
        });
    }

    if (deactivateBtn) {
        deactivateBtn.addEventListener('click', async function(e) {
            if (!e.target.onclick || e.target.onclick.call(e.target) === false) {
                return;
            }

            const btn = e.target;
            btn.disabled = true;
            btn.textContent = 'Deactivating...';

            try {
                const restUrl = (typeof wpApiSettings !== 'undefined' && wpApiSettings.root) ?
                    wpApiSettings.root + 'chimpmatic/v1/license/deactivate' :
                    '/wp-json/chimpmatic/v1/license/deactivate';

                const response = await fetch(restUrl, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'X-WP-Nonce': wpApiSettings?.nonce || ''
                    },
                    credentials: 'same-origin'
                });

                const result = await response.json();

                if (result.success) {
                    window.location.reload();
                } else {
                    alert('Deactivation failed: ' + (result.message || 'Unknown error'));
                    btn.disabled = false;
                    btn.textContent = 'Deactivate License For This Site';
                }
            } catch (error) {
                alert('Error: ' + error.message);
                btn.disabled = false;
                btn.textContent = 'Deactivate License For This Site';
            }
        });
    }
});

// CF7 Integration Page License Activation/Deactivation
(function() {
    'use strict';

    const activateBtn = document.getElementById('cmatic-cf7-activate-btn');
    const deactivateBtn = document.getElementById('cmatic-cf7-deactivate-btn');
    const feedbackDiv = document.getElementById('cmatic-cf7-license-feedback');

    let form = activateBtn ? activateBtn.closest('form') : (deactivateBtn ? deactivateBtn.closest('form') : null);

    if (!form && activateBtn) {
        let element = activateBtn.parentElement;
        while (element && element.tagName !== 'FORM') {
            element = element.parentElement;
        }
        form = element;
    }

    function showFeedback(message, type = 'info') {
        if (!feedbackDiv) return;

        feedbackDiv.textContent = message;
        feedbackDiv.style.display = 'block';

        if (type === 'success') {
            feedbackDiv.style.backgroundColor = '#d4edda';
            feedbackDiv.style.color = '#155724';
            feedbackDiv.style.border = '1px solid #c3e6cb';
        } else if (type === 'error') {
            feedbackDiv.style.backgroundColor = '#f8d7da';
            feedbackDiv.style.color = '#721c24';
            feedbackDiv.style.border = '1px solid #f5c6cb';
        } else {
            feedbackDiv.style.backgroundColor = '#d1ecf1';
            feedbackDiv.style.color = '#0c5460';
            feedbackDiv.style.border = '1px solid #bee5eb';
        }
    }

    function hideFeedback() {
        if (feedbackDiv) {
            feedbackDiv.style.display = 'none';
        }
    }

    if (activateBtn) {
        activateBtn.addEventListener('click', async function(e) {
            e.preventDefault();

            const licenseKey = document.getElementById('license_key').value.trim();
            const productId = document.getElementById('product_id').value.trim();

            if (!licenseKey || !productId) {
                showFeedback('Please enter both License Key and Product ID', 'error');
                return;
            }

            activateBtn.disabled = true;
            activateBtn.textContent = 'Activating...';
            hideFeedback();

            try {
                const restUrl = (typeof wpApiSettings !== 'undefined' && wpApiSettings.root) ?
                    wpApiSettings.root + 'chimpmatic/v1/license/activate' :
                    '/wp-json/chimpmatic/v1/license/activate';

                const response = await fetch(restUrl, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'X-WP-Nonce': wpApiSettings?.nonce || ''
                    },
                    credentials: 'same-origin',
                    body: JSON.stringify({
                        license_key: licenseKey,
                        product_id: productId
                    })
                });

                const result = await response.json();

                if (result.success) {
                    showFeedback('License activated successfully!', 'success');

                    setTimeout(function() {
                        window.location.reload();
                    }, 1000);
                } else {
                    showFeedback(result.message || 'Activation failed', 'error');
                    activateBtn.disabled = false;
                    activateBtn.textContent = 'Activate License';
                }
            } catch (error) {
                showFeedback('Network error: ' + error.message, 'error');
                activateBtn.disabled = false;
                activateBtn.textContent = 'Activate License';
            }
        });
    }

    if (deactivateBtn) {
        deactivateBtn.addEventListener('click', async function(e) {
            e.preventDefault();

            deactivateBtn.disabled = true;
            deactivateBtn.textContent = 'Deactivating...';
            hideFeedback();

            try {
                const restUrl = (typeof wpApiSettings !== 'undefined' && wpApiSettings.root) ?
                    wpApiSettings.root + 'chimpmatic/v1/license/deactivate' :
                    '/wp-json/chimpmatic/v1/license/deactivate';

                const response = await fetch(restUrl, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'X-WP-Nonce': wpApiSettings?.nonce || ''
                    },
                    credentials: 'same-origin'
                });

                const result = await response.json();

                if (result.success) {
                    showFeedback('License deactivated successfully!', 'success');

                    setTimeout(function() {
                        window.location.reload();
                    }, 1000);
                } else {
                    showFeedback(result.message || 'Deactivation failed', 'error');
                    deactivateBtn.disabled = false;
                    deactivateBtn.textContent = 'Deactivate License';
                }
            } catch (error) {
                showFeedback('Network error: ' + error.message, 'error');
                deactivateBtn.disabled = false;
                deactivateBtn.textContent = 'Deactivate License';
            }
        });
    }
})();

// Dependency Update Handler
(function() {
    'use strict';

    const updateBtn = document.querySelector('.cmatic-update-dependencies-btn');
    if (updateBtn) {
        updateBtn.addEventListener('click', function(e) {
            updateBtn.disabled = true;
            updateBtn.textContent = 'Updating...';
            updateBtn.style.opacity = '0.6';

            const dismissBtn = document.querySelector('.cmatic-dismiss-notice-btn');
            if (dismissBtn) {
                dismissBtn.disabled = true;
                dismissBtn.style.opacity = '0.6';
            }

            const noticeDiv = updateBtn.closest('.notice');
            if (noticeDiv) {
                const dismissX = noticeDiv.querySelector('.notice-dismiss');
                if (dismissX) {
                    dismissX.style.pointerEvents = 'none';
                    dismissX.style.opacity = '0.3';
                }
            }
        });
    }

    const dismissBtn = document.querySelector('.cmatic-dismiss-notice-btn');
    if (dismissBtn) {
        dismissBtn.addEventListener('click', function(e) {
            e.preventDefault();

            const nonce = dismissBtn.getAttribute('data-nonce');
            if (!nonce) {
                return;
            }

            dismissBtn.disabled = true;
            dismissBtn.textContent = 'Dismissing...';

            const restUrl = getRestUrl() + REST_ENDPOINTS.NOTICES_DISMISS;

            fetch(restUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-WP-Nonce': wpApiSettings?.nonce || ''
                },
                credentials: 'same-origin',
                body: JSON.stringify({})
            })
            .then(response => response.json())
            .then(result => {
                if (result.success) {
                    const noticeDiv = dismissBtn.closest('.notice');
                    if (noticeDiv) {
                        noticeDiv.style.transition = 'opacity 0.3s';
                        noticeDiv.style.opacity = '0';
                        setTimeout(function() {
                            noticeDiv.remove();
                        }, 300);
                    }
                } else {
                    dismissBtn.disabled = false;
                    dismissBtn.textContent = 'Dismiss';
                }
            })
            .catch(error => {
                dismissBtn.disabled = false;
                dismissBtn.textContent = 'Dismiss';
            });
        });
    }
})();
