<?php
/**
 * ChimpMatic Lite - Migration
 *
 * @package ChimpMatic_Lite
 */

defined( 'ABSPATH' ) || exit;

/**
 * Run migration on plugins_loaded (very early, priority 1).
 *
 * Copies values from old scattered options to consolidated cmatic array,
 * then deletes old options. Uses verify-before-delete pattern for safety.
 *
 * Options being migrated:
 * - chimpmatic-update       -> cmatic['auto_update']
 * - cmatic_log_on           -> cmatic['debug']
 * - cmatic_do_activation_redirect -> cmatic['activation_redirect']
 * - cmatic_news_retry_count -> cmatic['news']['retry_count']
 * - csyncr_last_weekly_run  -> cmatic['telemetry']['last_run']
 *
 * @return void
 */
function cmatic_run_migration() {
	// Skip if mce_get_cmatic helper isn't available yet
	if ( ! function_exists( 'mce_get_cmatic' ) || ! function_exists( 'mce_update_cmatic' ) ) {
		return;
	}

	// Skip if already migrated (db_version >= 2)
	$db_version = mce_get_cmatic( 'db_version' );
	if ( $db_version && $db_version >= 2 ) {
		return;
	}

	$migrated = array();

	// Migration 1: chimpmatic-update -> auto_update
	$old_auto_update = get_option( 'chimpmatic-update' );
	if ( false !== $old_auto_update ) {
		$new_value = ( '1' === $old_auto_update ) ? 1 : 0;
		mce_update_cmatic( 'auto_update', $new_value );

		// Verify before delete
		if ( (int) mce_get_cmatic( 'auto_update' ) === $new_value ) {
			delete_option( 'chimpmatic-update' );
			$migrated[] = 'auto_update=' . $new_value;
		}
	}

	// Migration 2: cmatic_log_on -> debug
	$old_debug = get_option( 'cmatic_log_on' );
	if ( false !== $old_debug ) {
		$new_value = ( 'on' === $old_debug || '1' === $old_debug ) ? 1 : 0;
		mce_update_cmatic( 'debug', $new_value );

		if ( (int) mce_get_cmatic( 'debug' ) === $new_value ) {
			delete_option( 'cmatic_log_on' );
			$migrated[] = 'debug=' . $new_value;
		}
	}

	// Migration 3: cmatic_do_activation_redirect -> activation_redirect
	$old_redirect = get_option( 'cmatic_do_activation_redirect' );
	if ( false !== $old_redirect ) {
		$new_value = (bool) $old_redirect;
		mce_update_cmatic( 'activation_redirect', $new_value );

		// Boolean comparison - both should be same truthiness
		if ( (bool) mce_get_cmatic( 'activation_redirect' ) === $new_value ) {
			delete_option( 'cmatic_do_activation_redirect' );
			$migrated[] = 'activation_redirect=' . ( $new_value ? 'true' : 'false' );
		}
	}

	// Migration 4: cmatic_news_retry_count -> news.retry_count
	$old_news_count = get_option( 'cmatic_news_retry_count' );
	if ( false !== $old_news_count ) {
		$new_value = (int) $old_news_count;
		mce_update_cmatic( 'news.retry_count', $new_value );

		if ( (int) mce_get_cmatic( 'news.retry_count' ) === $new_value ) {
			delete_option( 'cmatic_news_retry_count' );
			$migrated[] = 'news.retry_count=' . $new_value;
		}
	}

	// Migration 5: csyncr_last_weekly_run -> telemetry.last_run
	$old_last_run = get_option( 'csyncr_last_weekly_run' );
	if ( false !== $old_last_run ) {
		$new_value = (int) $old_last_run;
		mce_update_cmatic( 'telemetry.last_run', $new_value );

		if ( (int) mce_get_cmatic( 'telemetry.last_run' ) === $new_value ) {
			delete_option( 'csyncr_last_weekly_run' );
			$migrated[] = 'telemetry.last_run=' . $new_value;
		}
	}

	// Mark migration complete
	mce_update_cmatic( 'db_version', 2 );

	// Log migration for debugging (only in WP_DEBUG mode)
	if ( defined( 'WP_DEBUG' ) && WP_DEBUG && ! empty( $migrated ) ) {
		error_log( '[ChimpMatic Lite] Migration complete. Consolidated: ' . implode( ', ', $migrated ) );
	}
}

// Run early on plugins_loaded (after activate.php defines helpers)
add_action( 'plugins_loaded', 'cmatic_run_migration', 1 );

/**
 * Migration 6: Clean up old csyncr_ cron events and transients.
 *
 * This runs ONCE to clean up old scheduled events before the new
 * cmatic_ prefixed events are registered. Prevents orphaned crons.
 *
 * @return void
 */
function cmatic_migrate_csyncr_to_cmatic() {
	// Skip if helper not available.
	if ( ! function_exists( 'mce_get_cmatic' ) || ! function_exists( 'mce_update_cmatic' ) ) {
		return;
	}

	// Skip if already done (db_version >= 3).
	$db_version = mce_get_cmatic( 'db_version' );
	if ( $db_version && $db_version >= 3 ) {
		return;
	}

	$migrated = array();

	// 1. Clear old csyncr_weekly_telemetry cron.
	$weekly_timestamp = wp_next_scheduled( 'csyncr_weekly_telemetry' );
	if ( $weekly_timestamp ) {
		wp_unschedule_event( $weekly_timestamp, 'csyncr_weekly_telemetry' );
		$migrated[] = 'csyncr_weekly_telemetry';
	}

	// 2. Clear old csyncr_metrics_heartbeat cron.
	$heartbeat_timestamp = wp_next_scheduled( 'csyncr_metrics_heartbeat' );
	if ( $heartbeat_timestamp ) {
		wp_unschedule_event( $heartbeat_timestamp, 'csyncr_metrics_heartbeat' );
		$migrated[] = 'csyncr_metrics_heartbeat';
	}

	// 3. Clear old csyncr_admin_checked transient.
	delete_transient( 'csyncr_admin_checked' );

	// 4. Clear ALL csyncr_ cron events (safety net).
	$crons = _get_cron_array();
	if ( is_array( $crons ) ) {
		foreach ( $crons as $timestamp => $cron_hooks ) {
			foreach ( $cron_hooks as $hook => $events ) {
				if ( strpos( $hook, 'csyncr_' ) === 0 ) {
					foreach ( $events as $key => $event ) {
						wp_unschedule_event( $timestamp, $hook );
						if ( ! in_array( $hook, $migrated, true ) ) {
							$migrated[] = $hook;
						}
					}
				}
			}
		}
	}

	// Mark migration complete.
	mce_update_cmatic( 'db_version', 3 );

	// Log migration.
	if ( defined( 'WP_DEBUG' ) && WP_DEBUG && ! empty( $migrated ) ) {
		// phpcs:ignore WordPress.PHP.DevelopmentFunctions.error_log_error_log -- Debug logging only.
		error_log( '[ChimpMatic Lite] Cron migration complete. Cleaned: ' . implode( ', ', $migrated ) );
	}
}

// Run cron cleanup BEFORE main migration (priority 0).
add_action( 'plugins_loaded', 'cmatic_migrate_csyncr_to_cmatic', 0 );
