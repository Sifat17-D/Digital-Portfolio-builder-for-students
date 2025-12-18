<?php
/**
 * ChimpMatic Lite - Notification
 *
 * @package ChimpMatic_Lite
 */

defined( 'ABSPATH' ) || exit;

class Cmatic_Notification {

	/**
	 * Notification type: Error (highest priority).
	 *
	 * @var string
	 */
	const ERROR = 'error';

	/**
	 * Notification type: Warning.
	 *
	 * @var string
	 */
	const WARNING = 'warning';

	/**
	 * Notification type: Info.
	 *
	 * @var string
	 */
	const INFO = 'info';

	/**
	 * Notification type: Success (lowest priority).
	 *
	 * @var string
	 */
	const SUCCESS = 'success';

	/**
	 * The notification message.
	 *
	 * @var string
	 */
	private $message;

	/**
	 * Notification options.
	 *
	 * @var array
	 */
	private $options = array();

	/**
	 * Default options for notifications.
	 *
	 * @var array
	 */
	private $defaults = array(
		'type'          => self::INFO,
		'id'            => '',
		'user_id'       => null,
		'priority'      => 0.5,
		'dismissal_key' => null,
		'capabilities'  => array( 'manage_options' ),
		'link'          => '',
		'link_text'     => '',
	);

	/**
	 * Constructor.
	 *
	 * @param string $message Notification message.
	 * @param array  $options Notification options.
	 */
	public function __construct( $message, $options = array() ) {
		$this->message = $message;
		$this->options = wp_parse_args( $options, $this->defaults );

		// Default user_id to current user.
		if ( null === $this->options['user_id'] ) {
			$this->options['user_id'] = get_current_user_id();
		}

		// Clamp priority between 0 and 1.
		$this->options['priority'] = min( 1, max( 0, $this->options['priority'] ) );
	}

	/**
	 * Get notification ID.
	 *
	 * @return string
	 */
	public function get_id() {
		return $this->options['id'];
	}

	/**
	 * Get notification message.
	 *
	 * @return string
	 */
	public function get_message() {
		return $this->message;
	}

	/**
	 * Get notification type.
	 *
	 * @return string
	 */
	public function get_type() {
		return $this->options['type'];
	}

	/**
	 * Get notification priority.
	 *
	 * @return float
	 */
	public function get_priority() {
		return $this->options['priority'];
	}

	/**
	 * Get user ID.
	 *
	 * @return int
	 */
	public function get_user_id() {
		return (int) $this->options['user_id'];
	}

	/**
	 * Get dismissal key.
	 *
	 * @return string
	 */
	public function get_dismissal_key() {
		if ( empty( $this->options['dismissal_key'] ) ) {
			return $this->options['id'];
		}
		return $this->options['dismissal_key'];
	}

	/**
	 * Get link URL.
	 *
	 * @return string
	 */
	public function get_link() {
		return $this->options['link'];
	}

	/**
	 * Get link text.
	 *
	 * @return string
	 */
	public function get_link_text() {
		return $this->options['link_text'];
	}

	/**
	 * Check if notification is persistent (has an ID).
	 *
	 * @return bool
	 */
	public function is_persistent() {
		return ! empty( $this->options['id'] );
	}

	/**
	 * Check if the notification should display for current user.
	 *
	 * @return bool
	 */
	public function display_for_current_user() {
		if ( ! $this->is_persistent() ) {
			return true;
		}

		return $this->user_has_capabilities();
	}

	/**
	 * Check if current user has required capabilities.
	 *
	 * @return bool
	 */
	private function user_has_capabilities() {
		$capabilities = $this->options['capabilities'];

		if ( empty( $capabilities ) ) {
			return true;
		}

		foreach ( $capabilities as $capability ) {
			if ( ! current_user_can( $capability ) ) {
				return false;
			}
		}

		return true;
	}

	/**
	 * Convert to array for storage.
	 *
	 * @return array
	 */
	public function to_array() {
		return array(
			'message' => $this->message,
			'options' => $this->options,
		);
	}

	/**
	 * Create notification from array (from storage).
	 *
	 * @param array $data Stored notification data.
	 * @return self
	 */
	public static function from_array( $data ) {
		$message = isset( $data['message'] ) ? $data['message'] : '';
		$options = isset( $data['options'] ) ? $data['options'] : array();
		return new self( $message, $options );
	}
}
