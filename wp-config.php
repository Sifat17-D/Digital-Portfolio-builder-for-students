<?php
/**
 * The base configuration for WordPress
 *
 * The wp-config.php creation script uses this file during the installation.
 * You don't have to use the website, you can copy this file to "wp-config.php"
 * and fill in the values.
 *
 * This file contains the following configurations:
 *
 * * Database settings
 * * Secret keys
 * * Database table prefix
 * * ABSPATH
 *
 * @link https://developer.wordpress.org/advanced-administration/wordpress/wp-config/
 *
 * @package WordPress
 */

// ** Database settings - You can get this info from your web host ** //
/** The name of the database for WordPress */
define( 'DB_NAME', 'digital_portfolio_builder' );

/** Database username */
define( 'DB_USER', 'root' );

/** Database password */
define( 'DB_PASSWORD', '' );

/** Database hostname */
define( 'DB_HOST', 'localhost' );

/** Database charset to use in creating database tables. */
define( 'DB_CHARSET', 'utf8mb4' );

/** The database collate type. Don't change this if in doubt. */
define( 'DB_COLLATE', '' );

/**#@+
 * Authentication unique keys and salts.
 *
 * Change these to different unique phrases! You can generate these using
 * the {@link https://api.wordpress.org/secret-key/1.1/salt/ WordPress.org secret-key service}.
 *
 * You can change these at any point in time to invalidate all existing cookies.
 * This will force all users to have to log in again.
 *
 * @since 2.6.0
 */
define( 'AUTH_KEY',         '8U*O:_H kr^p!uNDvEnGFR!s]2P__f?&/`;L,E(D(HV#9%*>J0NKYF(d^.1HhoII' );
define( 'SECURE_AUTH_KEY',  '+6l}luq6;;I)hcZg2&51tAjdabuP<h9Uc;*Na_mE#4HKTL-{NJne$z$92MX&Dq7Z' );
define( 'LOGGED_IN_KEY',    '&k2 ys!#=t0#}7A(E75{N{rcCulc,<@XmQC_C:6S4XTATOzYp|>#98[;YxRbf|_m' );
define( 'NONCE_KEY',        '.!(W:c@*C-w}=b(E<W)XqJp<y`<g@4Q6PX?ceATv[W=V-hUF%Y`3-GD>4(qASs=%' );
define( 'AUTH_SALT',        '~,guvTLDtiS[~W:ks&oDjn%oQVTeiu)nPAu)c!p#,[}Mop(U*7<Em lWr3X/5:j[' );
define( 'SECURE_AUTH_SALT', 'oTZ~?1%H:CPf;q9;@G_ZWGZ8m&| 3anvJ~N%.qqcmy-<~%K>_+:AuVQ:p9Q$ }{?' );
define( 'LOGGED_IN_SALT',   '6wjPXVJPLWuw-u>>8;bo44&=6{W8M>/dBaawaDRqOZCU(cMs+HTqr=%6psl0#?5u' );
define( 'NONCE_SALT',       '9-;QI>l,1V*8G! ^T7!WolLvjl^^ZPj4]8sFJ|pPu]36RzKjV^xM]iw}unmC!-1!' );

/**#@-*/

/**
 * WordPress database table prefix.
 *
 * You can have multiple installations in one database if you give each
 * a unique prefix. Only numbers, letters, and underscores please!
 *
 * At the installation time, database tables are created with the specified prefix.
 * Changing this value after WordPress is installed will make your site think
 * it has not been installed.
 *
 * @link https://developer.wordpress.org/advanced-administration/wordpress/wp-config/#table-prefix
 */
$table_prefix = 'wp_';

/**
 * For developers: WordPress debugging mode.
 *
 * Change this to true to enable the display of notices during development.
 * It is strongly recommended that plugin and theme developers use WP_DEBUG
 * in their development environments.
 *
 * For information on other constants that can be used for debugging,
 * visit the documentation.
 *
 * @link https://developer.wordpress.org/advanced-administration/debug/debug-wordpress/
 */
define( 'WP_DEBUG', false );

/* Add any custom values between this line and the "stop editing" line. */



/* That's all, stop editing! Happy publishing. */

/** Absolute path to the WordPress directory. */
if ( ! defined( 'ABSPATH' ) ) {
	define( 'ABSPATH', __DIR__ . '/' );
}

/** Sets up WordPress vars and included files. */
require_once ABSPATH . 'wp-settings.php';
