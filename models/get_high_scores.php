<?php
    require '../vendor/autoload.php';

    $dotenv = Dotenv\Dotenv::createImmutable( __DIR__ . '/..' );
    $dotenv->load();

    $data = array();

    // check for ajax
    if ( isset( $_POST['ajax'] ) ) {
        // connect to db
        $conn_string = "host={$_ENV['DB_HOST']} port={$_ENV['DB_PORT']} dbname={$_ENV['DB_NAME']} user={$_ENV['DB_USER']} password={$_ENV['DB_USER_PASS']} sslmode=require";
        $conn = pg_connect($conn_string);
        
        $query = "SELECT * FROM high_score ORDER BY score DESC LIMIT 15";
        $result = pg_query($conn, $query);
        
        while ( $row = pg_fetch_object( $result ) ) {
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
    
    