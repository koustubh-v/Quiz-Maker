<?php
// includes/class-quiz-maker-rest.php
class Quiz_Maker_REST {
    public function __construct() {
        add_action( 'rest_api_init', [ $this, 'register_routes' ] );
    }

    public function register_routes() {
        $namespace = 'quiz-maker/v1';

        // /quizzes (GET, POST)
        register_rest_route( $namespace, '/quizzes', [
            [
                'methods'             => 'POST',
                'callback'            => [ $this, 'create_quiz' ],
                'permission_callback' => [ $this, 'get_admin_permission' ],
            ],
            [
                'methods'             => 'GET',
                'callback'            => [ $this, 'get_quizzes' ],
                'permission_callback' => [ $this, 'get_admin_permission' ],
            ],
        ]);

        // /quizzes/<id> (GET, PUT, DELETE)
        register_rest_route( $namespace, '/quizzes/(?P<id>\d+)', [
            [
                'methods'             => 'GET',
                'callback'            => [ $this, 'get_quiz' ],
                'permission_callback' => [ $this, 'get_admin_permission' ],
            ],
            [
                'methods'             => 'PUT',
                'callback'            => [ $this, 'update_quiz' ],
                'permission_callback' => [ $this, 'get_admin_permission' ],
            ],
            [
                'methods'             => 'DELETE',
                'callback'            => [ $this, 'delete_quiz' ],
                'permission_callback' => [ $this, 'get_admin_permission' ],
            ],
        ]);

        // /quizzes/<id>/questions (GET, POST)
        register_rest_route( $namespace, '/quizzes/(?P<id>\d+)/questions', [
            [
                'methods'             => 'POST',
                'callback'            => [ $this, 'save_questions' ],
                'permission_callback' => [ $this, 'get_admin_permission' ],
            ],
            [
                'methods'             => 'GET',
                'callback'            => [ $this, 'get_questions' ],
                'permission_callback' => [ $this, 'get_admin_permission' ],
            ],
        ]);
        
        // /quizzes/<id>/results (GET)
        register_rest_route( $namespace, '/quizzes/(?P<id>\d+)/results', [
             [
                'methods'             => 'GET',
                'callback'            => [ $this, 'get_quiz_results' ],
                'permission_callback' => [ $this, 'get_admin_permission' ],
            ],
        ]);

        // /results/<attempt_id> (DELETE)
        register_rest_route( $namespace, '/results/(?P<id>\d+)', [
             [
                'methods'             => 'DELETE',
                'callback'            => [ $this, 'delete_attempt' ],
                'permission_callback' => [ $this, 'get_admin_permission' ],
            ],
        ]);
    }

    public function get_admin_permission() {
        return current_user_can( 'manage_options' );
    }

    // --- Callback Implementations ---

    public function create_quiz( WP_REST_Request $request ) {
        global $wpdb;
        $params = $request->get_json_params();
        
        $result = $wpdb->insert(
            $wpdb->prefix . 'quizmaker_quizzes',
            [
                'quiz_name'          => sanitize_text_field( $params['name'] ),
                'questions_per_set'  => intval( $params['questionsPerSet'] ),
                'num_sets'           => intval( $params['numSets'] ),
                'passing_percentage' => intval( $params['passingPercentage'] ),
                'max_attempts'       => intval( $params['maxAttempts'] ),
                'quiz_timer_minutes' => intval( $params['quizTimerMinutes'] ),
            ]
        );
        
        if ( $result === false ) {
            return new WP_Error( 'db_error', 'Could not create quiz. DB Error: ' . $wpdb->last_error, [ 'status' => 500 ] );
        }
        $quiz_id = $wpdb->insert_id;

        return new WP_REST_Response( [ 'success' => true, 'quiz_id' => $quiz_id ], 201 );
    }

    public function update_quiz( WP_REST_Request $request ) {
        global $wpdb;
        $quiz_id = (int) $request['id'];
        $params = $request->get_json_params();
        
        $result = $wpdb->update(
            $wpdb->prefix . 'quizmaker_quizzes',
            [
                'quiz_name'          => sanitize_text_field( $params['name'] ),
                'questions_per_set'  => intval( $params['questionsPerSet'] ),
                'num_sets'           => intval( $params['numSets'] ),
                'passing_percentage' => intval( $params['passingPercentage'] ),
                'max_attempts'       => intval( $params['maxAttempts'] ),
                'quiz_timer_minutes' => intval( $params['quizTimerMinutes'] ),
            ],
            [ 'quiz_id' => $quiz_id ]
        );

        if ( $result === false ) {
            return new WP_Error( 'db_error', 'Could not update quiz. DB Error: ' . $wpdb->last_error, [ 'status' => 500 ] );
        }

        return new WP_REST_Response( [ 'success' => true, 'quiz_id' => $quiz_id ], 200 );
    }

    public function delete_quiz( WP_REST_Request $request ) {
        global $wpdb;
        $quiz_id = (int) $request['id'];

        // 1. Delete the main quiz
        $wpdb->delete( $wpdb->prefix . 'quizmaker_quizzes', [ 'quiz_id' => $quiz_id ] );
        // 2. Delete all its questions
        $wpdb->delete( $wpdb->prefix . 'quizmaker_questions', [ 'quiz_id' => $quiz_id ] );
        // 3. Delete all user attempts for it
        $wpdb->delete( $wpdb->prefix . 'quizmaker_user_attempts', [ 'quiz_id' => $quiz_id ] );

        return new WP_REST_Response( [ 'success' => true, 'message' => 'Quiz deleted.' ], 200 );
    }


    public function get_quizzes( WP_REST_Request $request ) {
        global $wpdb;
        $results = $wpdb->get_results( "SELECT * FROM {$wpdb->prefix}quizmaker_quizzes ORDER BY quiz_id DESC" );
        return new WP_REST_Response( $results, 200 );
    }

    public function get_quiz( WP_REST_Request $request ) {
        global $wpdb;
        $quiz_id = (int) $request['id'];
        $result = $wpdb->get_row( $wpdb->prepare( "SELECT * FROM {$wpdb->prefix}quizmaker_quizzes WHERE quiz_id = %d", $quiz_id ) );
        
        if ( ! $result ) {
            return new WP_Error( 'not_found', 'Quiz not found.', [ 'status' => 404 ] );
        }
        return new WP_REST_Response( $result, 200 );
    }

    public function save_questions( WP_REST_Request $request ) {
        global $wpdb;
        $quiz_id = (int) $request['id'];
        $params = $request->get_json_params();
        
        if ( ! isset( $params['questions'] ) || ! is_array( $params['questions'] ) ) {
            return new WP_Error( 'invalid_data', 'Invalid questions data.', [ 'status' => 400 ] );
        }

        $questions = $params['questions'];
        $table = $wpdb->prefix . 'quizmaker_questions';

        // Clear existing questions for this quiz
        $wpdb->delete( $table, [ 'quiz_id' => $quiz_id ], [ '%d' ] );

        // Loop and insert all questions
        foreach ( $questions as $q ) {
            // Basic validation
            if ( empty( $q['text'] ) || empty( $q['type'] ) ) {
                continue;
            }

            $wpdb->insert( $table, [
                'quiz_id'         => $quiz_id,
                'set_number'      => intval( $q['set'] ),
                'question_text'   => wp_kses_post( $q['text'] ),
                'question_type'   => sanitize_text_field( $q['type'] ),
                'question_data'   => wp_json_encode( $q['data'] ), // Store as TEXT (JSON encoded string)
                'marks'           => intval( $q['marks'] ),
            ]);
        }
        return new WP_REST_Response( [ 'success' => true, 'message' => 'Questions saved.' ], 200 );
    }

    public function get_questions( WP_REST_Request $request ) {
        global $wpdb;
        $quiz_id = (int) $request['id'];
        $results = $wpdb->get_results( $wpdb->prepare( "SELECT * FROM {$wpdb->prefix}quizmaker_questions WHERE quiz_id = %d", $quiz_id ) );

        foreach ( $results as $result ) {
            $result->data = json_decode( $result->question_data );
            $result->id = $result->question_id; 
        }

        return new WP_REST_Response( $results, 200 );
    }

    public function get_quiz_results( WP_REST_Request $request ) {
        global $wpdb;
        $quiz_id = (int) $request['id'];
        
        $results = $wpdb->get_results( $wpdb->prepare(
            "SELECT a.*, u.display_name AS student_name, u.user_email
             FROM {$wpdb->prefix}quizmaker_user_attempts a
             JOIN {$wpdb->users} u ON a.user_id = u.ID
             WHERE a.quiz_id = %d
             ORDER BY a.attempt_time DESC",
            $quiz_id
        ) );

        // Format dates and ensure correct types
        foreach ( $results as $row ) {
            // 12-hour format: "Jan 10, 2026 12:30 PM"
            if ( ! empty( $row->attempt_time ) ) {
                $row->formatted_date = date( 'M j, Y h:i A', strtotime( $row->attempt_time ) ); 
            } else {
                $row->formatted_date = '-';
            }
            
            $row->score = intval($row->score);
            $row->total_marks = intval($row->total_marks);
            $row->percentage = ($row->total_marks > 0) ? round(($row->score / $row->total_marks) * 100, 1) : 0;
            $row->is_pass = (bool) $row->is_pass;
        }

        return new WP_REST_Response( $results, 200 );
    }

    public function delete_attempt( WP_REST_Request $request ) {
        global $wpdb;
        $attempt_id = (int) $request['id'];
        
        $result = $wpdb->delete(
            $wpdb->prefix . 'quizmaker_user_attempts',
            [ 'attempt_id' => $attempt_id ],
            [ '%d' ]
        );

        if ( $result === false ) {
            return new WP_Error( 'db_error', 'Could not delete attempt.', [ 'status' => 500 ] );
        }

        return new WP_REST_Response( [ 'success' => true, 'message' => 'Attempt deleted.' ], 200 );
    }
}

