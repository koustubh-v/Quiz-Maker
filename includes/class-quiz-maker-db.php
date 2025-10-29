<?php
// includes/class-quiz-maker-db.php
class Quiz_Maker_DB {
    public static function create_tables() {
        global $wpdb;
        $charset_collate = $wpdb->get_charset_collate();
        require_once( ABSPATH . 'wp-admin/includes/upgrade.php' );

        $table_prefix = $wpdb->prefix;

        // 1. Quizzes Table
        $sql_quizzes = "CREATE TABLE {$table_prefix}quizmaker_quizzes (
            quiz_id BIGINT(20) UNSIGNED NOT NULL AUTO_INCREMENT,
            quiz_name VARCHAR(255) NOT NULL,
            questions_per_set INT UNSIGNED NOT NULL,
            num_sets INT UNSIGNED NOT NULL,
            passing_percentage TINYINT UNSIGNED NOT NULL DEFAULT 75,
            max_attempts TINYINT UNSIGNED NOT NULL DEFAULT 3,
            quiz_timer_minutes INT UNSIGNED NOT NULL DEFAULT 0,
            created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY  (quiz_id)
        ) $charset_collate;";
        dbDelta( $sql_quizzes );

        // 2. Questions Table
        $sql_questions = "CREATE TABLE {$table_prefix}quizmaker_questions (
            question_id BIGINT(20) UNSIGNED NOT NULL AUTO_INCREMENT,
            quiz_id BIGINT(20) UNSIGNED NOT NULL,
            set_number INT UNSIGNED NOT NULL,
            question_text TEXT NOT NULL,
            question_type VARCHAR(20) NOT NULL,
            question_data TEXT NOT NULL,
            marks INT UNSIGNED NOT NULL DEFAULT 1,
            PRIMARY KEY  (question_id),
            KEY quiz_id (quiz_id)
        ) $charset_collate;";
        dbDelta( $sql_questions );

        // 3. User Attempts Table
        $sql_user_attempts = "CREATE TABLE {$table_prefix}quizmaker_user_attempts (
            attempt_id BIGINT(20) UNSIGNED NOT NULL AUTO_INCREMENT,
            user_id BIGINT(20) UNSIGNED NOT NULL,
            quiz_id BIGINT(20) UNSIGNED NOT NULL,
            course_id BIGINT(20) UNSIGNED NOT NULL,
            set_number_taken INT UNSIGNED NOT NULL,
            score INT UNSIGNED NOT NULL,
            total_marks INT UNSIGNED NOT NULL,
            is_pass BOOLEAN NOT NULL DEFAULT 0,
            attempt_number INT UNSIGNED NOT NULL,
            attempt_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            time_taken_seconds INT UNSIGNED,
            PRIMARY KEY  (attempt_id),
            KEY user_quiz (user_id, quiz_id)
        ) $charset_collate;";
        dbDelta( $sql_user_attempts );
        
        add_option( 'quiz_maker_version', QUIZ_MAKER_VERSION );
    }

    /**
     * Robust database updater.
     * This checks on every admin load and fixes common DB problems.
     */
    public static function check_and_update_db() {
        global $wpdb;
        $db_version = get_option( 'quiz_maker_version', '1.0.0' );

        // --- Fix 1: Add the timer column if it's missing ---
        $table_name = $wpdb->prefix . 'quizmaker_quizzes';
        $column_name = 'quiz_timer_minutes';
        $column_exists = $wpdb->get_var( $wpdb->prepare( "SHOW COLUMNS FROM `$table_name` LIKE %s", $column_name ) );
        if ( empty( $column_exists ) ) {
            $wpdb->query( "ALTER TABLE `$table_name` ADD `$column_name` INT UNSIGNED NOT NULL DEFAULT 0 AFTER `max_attempts`" );
        }

        // --- Fix 2: Change question_data column from JSON to TEXT if it's not already ---
        $table_name = $wpdb->prefix . 'quizmaker_questions';
        $column_name = 'question_data';
        $column_type = $wpdb->get_var( $wpdb->prepare( "SELECT DATA_TYPE FROM INFORMATION_SCHEMA.COLUMNS WHERE table_schema = %s AND table_name = %s AND column_name = %s", DB_NAME, $table_name, $column_name ) );
        
        // If the column type is 'json' (or anything other than 'text'), change it to 'text'
        if ( $column_type && strtolower( $column_type ) != 'text' ) {
            $wpdb->query( "ALTER TABLE `$table_name` MODIFY COLUMN `$column_name` TEXT NOT NULL" );
        }
        
        // Update the version in the DB so this doesn't run every time
        update_option( 'quiz_maker_version', QUIZ_MAKER_VERSION );
    }
}

