<?php
/**
 * ChimpMatic Lite - Admin Bar Menu
 *
 * @package ChimpMatic_Lite
 */

defined( 'ABSPATH' ) || exit;

class Cmatic_Admin_Bar_Menu {

	/**
	 * Menu identifier for the admin bar.
	 *
	 * @var string
	 */
	const MENU_IDENTIFIER = 'chimpmatic-menu';

	/**
	 * Singleton instance.
	 *
	 * @var self|null
	 */
	private static $instance = null;

	/**
	 * Get singleton instance.
	 *
	 * @return self
	 */
	public static function instance() {
		if ( null === self::$instance ) {
			self::$instance = new self();
		}
		return self::$instance;
	}

	/**
	 * Private constructor to enforce singleton pattern.
	 */
	private function __construct() {
		$this->register_hooks();
	}

	/**
	 * Register WordPress hooks.
	 *
	 * @return void
	 */
	private function register_hooks() {
		add_action( 'admin_bar_menu', array( $this, 'add_menu' ), 95 );
		add_action( 'wp_enqueue_scripts', array( $this, 'enqueue_assets' ) );
		add_action( 'admin_enqueue_scripts', array( $this, 'enqueue_assets' ) );
	}

	/**
	 * Check if user can see the menu.
	 *
	 * @return bool
	 */
	private function can_show_menu() {
		return current_user_can( 'manage_options' ) && is_admin_bar_showing();
	}

	/**
	 * Add menu to admin bar.
	 *
	 * @param WP_Admin_Bar $wp_admin_bar Admin bar instance.
	 * @return void
	 */
	public function add_menu( WP_Admin_Bar $wp_admin_bar ) {
		if ( ! $this->can_show_menu() ) {
			return;
		}

		$this->add_root_menu( $wp_admin_bar );
		$this->add_submenu_items( $wp_admin_bar );
	}

	/**
	 * Add root menu item with icon and notification counter.
	 *
	 * @param WP_Admin_Bar $wp_admin_bar Admin bar instance.
	 * @return void
	 */
	private function add_root_menu( WP_Admin_Bar $wp_admin_bar ) {
		$notification_center = Cmatic_Notification_Center::get();
		$notification_count  = $notification_center->get_notification_count();

		// Icon + counter. Inline styles prevent layout jump on load.
		$icon_svg    = 'data:image/svg+xml;base64,' . $this->get_icon_base64();
		$icon_styles = 'width:26px;height:30px;float:left;background:url(\'' . esc_attr( $icon_svg ) . '\') center/20px no-repeat;';

		$title  = '<div id="cmatic-ab-icon" class="ab-item cmatic-logo svg" style="' . esc_attr( $icon_styles ) . '">';
		$title .= '<span class="screen-reader-text">' . esc_html__( 'Chimpmatic Lite', 'chimpmatic-lite' ) . '</span>';
		$title .= '</div>';

		if ( $notification_count > 0 ) {
			$title .= $this->get_notification_counter( $notification_count );
		}

		$wp_admin_bar->add_menu(
			array(
				'id'    => self::MENU_IDENTIFIER,
				'title' => $title,
				'href'  => $this->get_settings_url(),
			)
		);
	}

	/**
	 * Add submenu items to the dropdown.
	 *
	 * @param WP_Admin_Bar $wp_admin_bar Admin bar instance.
	 * @return void
	 */
	private function add_submenu_items( WP_Admin_Bar $wp_admin_bar ) {
		$notification_center = Cmatic_Notification_Center::get();
		$notification_count  = $notification_center->get_notification_count();

		// Notifications (only if count > 0).
		if ( $notification_count > 0 ) {
			$wp_admin_bar->add_menu(
				array(
					'parent' => self::MENU_IDENTIFIER,
					'id'     => 'chimpmatic-notifications',
					'title'  => esc_html__( 'Notifications', 'chimpmatic-lite' ) . ' ' . $this->get_notification_counter( $notification_count ),
					'href'   => $this->get_settings_url(),
				)
			);
		}

		// Settings.
		$wp_admin_bar->add_menu(
			array(
				'parent' => self::MENU_IDENTIFIER,
				'id'     => 'chimpmatic-settings',
				'title'  => esc_html__( 'Settings', 'chimpmatic-lite' ),
				'href'   => $this->get_settings_url(),
			)
		);

		// Documentation.
		$wp_admin_bar->add_menu(
			array(
				'parent' => self::MENU_IDENTIFIER,
				'id'     => 'chimpmatic-docs',
				'title'  => esc_html__( 'Documentation', 'chimpmatic-lite' ),
				'href'   => 'https://chimpmatic.com/help/?utm_source=plugin&utm_medium=adminbar&utm_campaign=docs',
				'meta'   => array(
					'target' => '_blank',
					'rel'    => 'noopener noreferrer',
				),
			)
		);

		// Support.
		$wp_admin_bar->add_menu(
			array(
				'parent' => self::MENU_IDENTIFIER,
				'id'     => 'chimpmatic-support',
				'title'  => esc_html__( 'Support', 'chimpmatic-lite' ),
				'href'   => 'https://chimpmatic.com/contact/?utm_source=plugin&utm_medium=adminbar&utm_campaign=support',
				'meta'   => array(
					'target' => '_blank',
					'rel'    => 'noopener noreferrer',
				),
			)
		);

		// Upgrade to Pro - styled as button.
		$wp_admin_bar->add_menu(
			array(
				'parent' => self::MENU_IDENTIFIER,
				'id'     => 'chimpmatic-upgrade',
				'title'  => esc_html__( 'Upgrade to Pro', 'chimpmatic-lite' ),
				'href'   => 'https://chimpmatic.com/pricing/?utm_source=plugin&utm_medium=adminbar&utm_campaign=upgrade',
				'meta'   => array(
					'target' => '_blank',
					'rel'    => 'noopener noreferrer',
				),
			)
		);
	}

	/**
	 * Get notification counter badge HTML.
	 *
	 * @param int $count Notification count.
	 * @return string
	 */
	private function get_notification_counter( $count ) {
		if ( $count < 1 ) {
			return '';
		}

		$screen_reader_text = sprintf(
			/* translators: %s: number of notifications */
			_n( '%s notification', '%s notifications', $count, 'chimpmatic-lite' ),
			number_format_i18n( $count )
		);

		return sprintf(
			'<div class="wp-core-ui wp-ui-notification cmatic-issue-counter"><span aria-hidden="true">%1$d</span><span class="screen-reader-text">%2$s</span></div>',
			(int) $count,
			esc_html( $screen_reader_text )
		);
	}

	/**
	 * Get the settings URL (same as plugin Settings link).
	 *
	 * Uses Cmatic_Plugin_Links for consistent URL generation.
	 *
	 * @return string
	 */
	private function get_settings_url() {
		if ( class_exists( 'Cmatic_Plugin_Links' ) ) {
			$url = Cmatic_Plugin_Links::get_settings_url();
			if ( ! empty( $url ) ) {
				return $url;
			}
		}

		return admin_url( 'admin.php?page=wpcf7' );
	}

	/**
	 * Enqueue admin bar assets (CSS).
	 *
	 * @return void
	 */
	public function enqueue_assets() {
		if ( ! $this->can_show_menu() ) {
			return;
		}

		$css = $this->get_inline_css();
		wp_add_inline_style( 'admin-bar', $css );
	}

	/**
	 * Get inline CSS for admin bar styling.
	 *
	 * @return string
	 */
	private function get_inline_css() {
		$icon_base64 = $this->get_icon_base64();

		$css = '
			/* Chimpmatic Logo Icon */
			#wpadminbar .cmatic-logo.svg {
				background-image: url("data:image/svg+xml;base64,' . $icon_base64 . '");
				background-position: center;
				background-repeat: no-repeat;
				background-size: 20px;
				float: left;
				height: 30px;
				width: 26px;
				margin-top: 2px;
			}

			/* Notification Counter Badge */
			#wpadminbar .cmatic-issue-counter {
				background-color: #d63638;
				border-radius: 9px;
				color: #fff;
				display: inline;
				padding: 1px 7px 1px 6px !important;
			}

			/* Upgrade Button - Chimpmatic Green */
			#wpadminbar .quicklinks #wp-admin-bar-chimpmatic-menu #wp-admin-bar-chimpmatic-menu-default li#wp-admin-bar-chimpmatic-upgrade {
				display: flex;
			}
			#wpadminbar .quicklinks #wp-admin-bar-chimpmatic-menu #wp-admin-bar-chimpmatic-menu-default li#wp-admin-bar-chimpmatic-upgrade .ab-item {
				align-items: center;
				border-color: transparent;
				border-radius: 6px;
				cursor: pointer;
				display: inline-flex;
				justify-content: center;
				margin: 8px 12px;
				background-color: #00be28;
				font-size: 13px;
				font-weight: 500;
				padding: 6px 10px;
				text-align: center;
				text-decoration: none;
				color: #fff !important;
			}
			#wpadminbar .quicklinks #wp-admin-bar-chimpmatic-menu #wp-admin-bar-chimpmatic-menu-default li#wp-admin-bar-chimpmatic-upgrade .ab-item:hover {
				background-color: #00a522;
				color: #fff !important;
			}

			/* Mobile adjustments */
			@media screen and (max-width: 782px) {
				#wpadminbar .cmatic-logo.svg {
					background-position: center 8px;
					background-size: 30px;
					height: 46px;
					width: 52px;
				}
				#wpadminbar .cmatic-logo + .cmatic-issue-counter {
					margin-left: -5px;
					margin-right: 10px;
				}
			}
		';

		return $css;
	}

	/**
	 * Get base64 encoded SVG icon (Mailchimp-style monkey/mail icon).
	 *
	 * @return string
	 */
	private function get_icon_base64() {
		// Simple mail envelope icon for Chimpmatic.
		$svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="%2382878c">'
			. '<path d="M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z"/>'
			. '</svg>';

		// phpcs:ignore WordPress.PHP.DiscouragedPHPFunctions.obfuscation_base64_encode -- Required for SVG data URI.
		return base64_encode( $svg );
	}
}
