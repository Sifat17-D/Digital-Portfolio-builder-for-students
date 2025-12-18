<?php
/**
 * ChimpMatic Lite - Bootstrap
 *
 * @package ChimpMatic_Lite
 */

defined( 'ABSPATH' ) || exit;


$modules = array(
	'activate.php',
	'services.php',
	'enqueue.php',
	'tools.php',
	'logger.php',
	'class-cmatic-news.php',
	'class-cmatic-header.php',
	'class-cmatic-plugin-links.php',
	'class-cmatic-api-panel.php',
	'class-cmatic-data-container.php',
	'class-cmatic-audiences.php',
	'handler.php',
	'events.php',
	'rest-api.php',
	'deactivation-survey-init.php',
);

// Dynamically require each module
foreach ( $modules as $module ) {
	$path = SPARTAN_MCE_PLUGIN_DIR . '/lib/' . $module;
	if ( file_exists( $path ) ) {
		require_once $path;
	}
}

// MIGRATION: Delete this block and lib/migration.php in next version
if ( file_exists( SPARTAN_MCE_PLUGIN_DIR . '/lib/migration.php' ) ) {
	require_once SPARTAN_MCE_PLUGIN_DIR . '/lib/migration.php';
}

// Admin Bar Notification System
require_once SPARTAN_MCE_PLUGIN_DIR . '/lib/AdminBar/class-cmatic-notification.php';
require_once SPARTAN_MCE_PLUGIN_DIR . '/lib/AdminBar/class-cmatic-notification-center.php';
require_once SPARTAN_MCE_PLUGIN_DIR . '/lib/AdminBar/class-cmatic-admin-bar-menu.php';

// Initialize Admin Bar (works on both frontend and admin when logged in)
Cmatic_Notification_Center::get();
Cmatic_Admin_Bar_Menu::instance();

// Initialize Signals (Telemetry System)
require_once SPARTAN_MCE_PLUGIN_DIR . '/lib/signals/autoload.php';

Cmatic\Metrics\Bootstrap::init(
	array(
		'plugin_basename' => SPARTAN_MCE_PLUGIN_BASENAME,
		'endpoint_url'    => 'https://ping.chimpmatic.com/wp-json/chimpmatic/v1/telemetry',
	)
);
