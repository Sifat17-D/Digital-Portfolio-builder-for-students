/**
 * ChimpMatic Lite - Promotional Form Injection
 *
 * @package ChimpMatic_Lite
 */

(function () {
	'use strict';

	if (document.readyState === 'loading') {
		document.addEventListener( 'DOMContentLoaded', injectPromoForm );
	} else {
		setTimeout( injectPromoForm, 100 );
	}

	function injectPromoForm() {
		const container = document.getElementById( 'promo-form-container' );
		if ( ! container) {
			return;
		}

		if (container.querySelector( 'form' )) {
			return;
		}

		const form = document.createElement( 'form' );
		form.setAttribute( 'action', 'https://chimpmatic.com/almost-there' );
		form.setAttribute( 'target', '_blank' );
		form.setAttribute( 'method', 'post' );
		form.className = 'cm-promo-form';

		const p = document.createElement( 'p' );

		const nameLabel       = document.createElement( 'label' );
		const nameSpan        = document.createElement( 'span' );
		nameSpan.className    = 'your-name';
		const nameInput       = document.createElement( 'input' );
		nameInput.type        = 'text';
		nameInput.name        = 'your-name';
		nameInput.size        = 40;
		nameInput.className   = 'cm-form-control cm-text';
		nameInput.placeholder = 'Your Name';
		nameInput.required    = true;

		if (typeof chimpmaticUserData !== 'undefined' && chimpmaticUserData.isLoggedIn && chimpmaticUserData.userName) {
			nameInput.value = chimpmaticUserData.userName;
		}

		nameSpan.appendChild( nameInput );
		nameLabel.appendChild( nameSpan );
		p.appendChild( nameLabel );
		p.appendChild( document.createElement( 'br' ) );

		const emailLabel       = document.createElement( 'label' );
		const emailSpan        = document.createElement( 'span' );
		emailSpan.className    = 'your-email';
		const emailInput       = document.createElement( 'input' );
		emailInput.type        = 'email';
		emailInput.name        = 'your-email';
		emailInput.size        = 40;
		emailInput.className   = 'cm-form-control cm-email';
		emailInput.placeholder = 'Your Email';
		emailInput.required    = true;

		if (typeof chimpmaticUserData !== 'undefined' && chimpmaticUserData.isLoggedIn && chimpmaticUserData.userEmail) {
			emailInput.value = chimpmaticUserData.userEmail;
		}

		emailSpan.appendChild( emailInput );
		emailLabel.appendChild( emailSpan );
		p.appendChild( emailLabel );
		p.appendChild( document.createElement( 'br' ) );

		const submitButton     = document.createElement( 'input' );
		submitButton.type      = 'submit';
		submitButton.value     = 'Send me the coupon';
		submitButton.className = 'button cm-submit';
		p.appendChild( submitButton );

		const hiddenFields = {
			'_wpcf7': '10181',
			'_wpcf7_version': '6.1.2',
			'_wpcf7_locale': 'en_US',
			'_wpcf7_unit_tag': 'wpcf7-f10181-p10182-o1',
			'_wpcf7_container_post': '10182'
		};

		for (const [name, value] of Object.entries( hiddenFields )) {
			const hidden = document.createElement( 'input' );
			hidden.type  = 'hidden';
			hidden.name  = name;
			hidden.value = value;
			form.appendChild( hidden );
		}

		form.appendChild( p );
		container.appendChild( form );
	}
})();
