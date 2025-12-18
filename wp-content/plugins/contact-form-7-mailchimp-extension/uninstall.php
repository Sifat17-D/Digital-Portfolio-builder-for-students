<?php
/**
 * ChimpMatic Lite - Uninstall
 *
 * @package ChimpMatic_Lite
 */

if ( ! defined( 'WP_UNINSTALL_PLUGIN' ) ) {
	exit;
}


// Legacy options (may still exist on pre-migration installs)
delete_option( 'mce_loyalty' );
delete_option( 'chimpmatic-update' );
delete_option( 'cmatic_log_on' );
delete_option( 'cmatic_do_activation_redirect' );
delete_option( 'cmatic_news_retry_count' );
delete_option( 'csyncr_last_weekly_run' );

// Consolidated main option (post-migration)
delete_option( 'cmatic' );


// Clear scheduled cron hooks (both old csyncr_ and new cmatic_ prefixed)
wp_clear_scheduled_hook( 'cmatic_daily_cron' );
wp_clear_scheduled_hook( 'cmatic_weekly_telemetry' );
wp_clear_scheduled_hook( 'cmatic_metrics_heartbeat' );
wp_clear_scheduled_hook( 'csyncr_weekly_telemetry' );
wp_clear_scheduled_hook( 'csyncr_metrics_heartbeat' );

global $wpdb;
$wpdb->query( $wpdb->prepare( "DELETE FROM {$wpdb->options} WHERE option_name LIKE %s", 'cf7_mch_%' ) );
