<?php
/**
 * Plugin Name:       Quiz Maker
 * Description:       Advanced quizzes for Tutor LMS.
 * Version:           2.0.1
 * Author:            Koustubh
 * Requires PHP:      8.0
 * Requires at least: 6.0
 * Text Domain:       quiz-maker
 */

if ( ! defined( 'ABSPATH' ) ) exit; // Exit if accessed directly

define( 'QUIZ_MAKER_VERSION', '2.0.4' );
define( 'QUIZ_MAKER_PATH', plugin_dir_path( __FILE__ ) );
define( 'QUIZ_MAKER_URL', plugin_dir_url( __FILE__ ) );

// 1. Database Activation
include_once( QUIZ_MAKER_PATH . 'includes/class-quiz-maker-db.php' );
register_activation_hook( __FILE__, [ 'Quiz_Maker_DB', 'create_tables' ] );

// 2. Load Core Classes
function quiz_maker_load_plugin() {
    // Check if Tutor LMS is active
    if ( ! function_exists( 'tutor' ) ) {
        add_action( 'admin_notices', function() {
            echo '<div class="notice notice-error"><p><strong>Quiz Maker</strong> requires <strong>Tutor LMS</strong> to be installed and activated.</p></div>';
        });
        return;
    }

    include_once( QUIZ_MAKER_PATH . 'includes/class-quiz-maker-rest.php' );
    include_once( QUIZ_MAKER_PATH . 'includes/class-quiz-maker-tutor.php' );
    include_once( QUIZ_MAKER_PATH . 'includes/class-quiz-maker-ajax.php' );
    include_once( QUIZ_MAKER_PATH . 'admin/class-quiz-maker-admin.php' );
    include_once( QUIZ_MAKER_PATH . 'frontend/class-quiz-maker-frontend.php' );

    // Initialize classes
    new Quiz_Maker_Admin();
    new Quiz_Maker_Frontend();
    new Quiz_Maker_REST();
    new Quiz_Maker_Tutor();
    new Quiz_Maker_AJAX();
}
add_action( 'plugins_loaded', 'quiz_maker_load_plugin' );

// --- NEW ROBUST UPDATE CHECKER ---
// This runs on admin load to check and fix the database.
add_action( 'admin_init', [ 'Quiz_Maker_DB', 'check_and_update_db' ] );
