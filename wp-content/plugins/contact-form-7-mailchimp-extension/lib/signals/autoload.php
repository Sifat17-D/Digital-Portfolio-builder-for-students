<?php
/**
 * Cmatic Metrics - PSR-4 Autoloader
 *
 * @package Cmatic\Metrics
 */

defined( 'ABSPATH' ) || exit;

spl_autoload_register(
	function ( $class ) {
		$prefix   = 'Cmatic\\Metrics\\';
		$base_dir = __DIR__ . '/';
		$len      = strlen( $prefix );

		if ( strncmp( $prefix, $class, $len ) !== 0 ) {
			return;
		}

		$file = $base_dir . str_replace( '\\', '/', substr( $class, $len ) ) . '.php';

		if ( file_exists( $file ) ) {
			require $file;
		}
	}
);
