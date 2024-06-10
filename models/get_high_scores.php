<?php
    require '../vendor/autoload.php';

    $dotenv = Dotenv\Dotenv::createImmutable( __DIR__ . '/..' );
    $dotenv->load();

    $data = array();

    // check for ajax
    if ( isset( $_POST['ajax'] ) ) {
        // connect to mysql
        $conn = mysqli_connect( $_ENV['DB_HOST'], $_ENV['DB_USER'], $_ENV['DB_USER_PASS'], $_ENV['DB_NAME'] );
        
        $query = "SELECT * FROM high_score ORDER BY score DESC LIMIT 15";

        $result = mysqli_query( $conn, $query );

        // loop through results
        while ( $row = mysqli_fetch_object( $result ) ) {
            array_push(
                $data,
                array(
                    "player" => $row->player,
                    "map"    => $row->map,
                    "wave"   => $row->wave,
                    "score"  => $row->score,
                    "timestamp" => $row->hsdate
                )
            );
        }
        
        echo json_encode( $data );
        exit();
    }
    
    echo json_encode( $data );
    
    