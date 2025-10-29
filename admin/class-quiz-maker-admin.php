<?php
// admin/class-quiz-maker-admin.php
class Quiz_Maker_Admin {
    public function __construct() {
        add_action( 'admin_menu', [ $this, 'add_admin_menu' ] );
    }

    public function add_admin_menu() {
        $hook_suffix = add_menu_page(
            __( 'Quiz Maker', 'quiz-maker' ),
            __( 'Quiz Maker', 'quiz-maker' ),
            'manage_options', // Capability
            'quiz-maker',     // Menu slug
            [ $this, 'render_admin_app' ],
            'dashicons-clipboard', // Icon
            25
        );
        
        // Only load our scripts on the plugin page
        add_action( 'admin_enqueue_scripts', [ $this, 'enqueue_admin_scripts' ] );
    }

    // This renders the root element for React
    public function render_admin_app() {
        echo '<div id="quiz-maker-admin-app">Loading Admin Panel...</div>';
    }

    // This enqueues the built React app
    public function enqueue_admin_scripts( $hook_suffix ) {
        // Check if we are on our plugin's page
        if ( 'toplevel_page_quiz-maker' !== $hook_suffix ) {
            return;
        }

        $asset_file_path = QUIZ_MAKER_PATH . 'admin/build/asset-manifest.json';

        if ( ! file_exists( $asset_file_path ) ) {
            wp_die( 'Quiz Maker admin app not built. Please run "npm run build" in the /admin folder.' );
        }
        
        $asset_manifest = json_decode( file_get_contents( $asset_file_path ), true );
        $entry_points = $asset_manifest['entrypoints'];

        // Find main.js and main.css files
        $main_js = '';
        $main_css = '';

        foreach ( $entry_points as $file ) {
            if ( substr( $file, -3 ) === '.js' ) {
                $main_js = $file;
            } elseif ( substr( $file, -4 ) === '.css' ) {
                $main_css = $file;
            }
        }

        // Enqueue JS
        if ( ! empty( $main_js ) ) {
            wp_enqueue_script(
                'quiz-maker-admin-app',
                QUIZ_MAKER_URL . 'admin/build/' . $main_js,
                [], 
                QUIZ_MAKER_VERSION,
                true // In footer
            );
        }

        // Enqueue CSS
        if ( ! empty( $main_css ) ) {
            wp_enqueue_style(
                'quiz-maker-admin-app',
                QUIZ_MAKER_URL . 'admin/build/' . $main_css,
                [],
                QUIZ_MAKER_VERSION
            );
        }

        // Pass data to React (API URL and Nonce)
        wp_localize_script(
            'quiz-maker-admin-app',
            'quizMakerData',
            [
                'apiUrl' => esc_url_raw( rest_url( 'quiz-maker/v1/' ) ),
                'nonce'  => wp_create_nonce( 'wp_rest' ),
            ]
        );
    }
}