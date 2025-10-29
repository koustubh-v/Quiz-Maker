<?php
// includes/class-quiz-maker-tutor.php
class Quiz_Maker_Tutor {
    public function __construct() {
        // 1. Add "Quiz Maker Results" tab to Tutor Student Dashboard
        add_filter( 'tutor_dashboard/nav_items/links', [ $this, 'add_dashboard_nav_item' ], 11 );
        add_action( 'tutor_dashboard/nav_items/pages', [ $this, 'add_dashboard_nav_page' ] );
        
        // 2. Hook for lesson completion (the "green tick")
        add_action( 'quiz_maker_lesson_passed', [ $this, 'mark_lesson_complete' ], 10, 3 );
    }

    // --- 1. Add Dashboard Tab ---
    public function add_dashboard_nav_item( $links ) {
        $links['quiz-maker-results'] = [
            'title' => __( 'Quiz Maker Results', 'quiz-maker' ),
            'icon'  => 'tutor-icon-clipboard-list',
        ];
        return $links;
    }

    public function add_dashboard_nav_page() {
        global $wpdb;
        $user_id = get_current_user_id();
        $results_query = $wpdb->prepare(
            "SELECT q.quiz_name, a.score, a.total_marks, a.is_pass, a.attempt_number, a.attempt_time
             FROM {$wpdb->prefix}quizmaker_user_attempts a
             JOIN {$wpdb->prefix}quizmaker_quizzes q ON a.quiz_id = q.quiz_id
             WHERE a.user_id = %d
             ORDER BY a.attempt_time DESC",
            $user_id
        );
        $results = $wpdb->get_results( $results_query );
        
        echo '<div class="tutor-dashboard-content-inner">';
        echo '<h3>' . __( 'My Quiz Maker Results', 'quiz-maker' ) . '</h3>';
        if ( empty( $results ) ) {
            echo '<p>' . __( 'You have not taken any Quiz Maker quizzes yet.', 'quiz-maker' ) . '</p>';
        } else {
            echo '<table class="tutor-table">';
            echo '<thead><tr><th>Quiz Name</th><th>Score</th><th>Status</th><th>Attempt</th><th>Date</th></tr></thead>';
            echo '<tbody>';
            foreach ( $results as $result ) {
                $status = $result->is_pass ? '<span style="color:green;">Pass</span>' : '<span style="color:red;">Fail</span>';
                echo '<tr>';
                echo '<td>' . esc_html( $result->quiz_name ) . '</td>';
                echo '<td>' . esc_html( $result->score ) . '/' . esc_html( $result->total_marks ) . '</td>';
                echo '<td>' . $status . '</td>';
                echo '<td>' . esc_html( $result->attempt_number ) . '</td>';
                echo '<td>' . esc_html( date_i18n( get_option( 'date_format' ), strtotime( $result->attempt_time ) ) ) . '</td>';
                echo '</tr>';
            }
            echo '</tbody></table>';
        }
        echo '</div>';
    }
    
    // --- 2. Mark Lesson Complete (THE "GREEN TICK" FUNCTION) ---
    public function mark_lesson_complete( $user_id, $lesson_id, $course_id ) {
        if ( function_exists( 'tutor_utils' ) && $lesson_id > 0 ) {
            // Check if lesson is already complete
            if ( ! tutor_utils()->is_completed_lesson( $lesson_id, $user_id ) ) {
                // Mark it complete
                tutor_utils()->mark_lesson_as_completed( $lesson_id, $user_id );
            }
            // Tutor LMS will automatically check if the course is finished
            // when the last lesson is marked complete.
        }
    }
}

