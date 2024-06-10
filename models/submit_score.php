<?php
    require '../vendor/autoload.php';

    $dotenv = Dotenv\Dotenv::createImmutable( __DIR__ . '/..' );
    $dotenv->load();

    // check for ajax
    if ( isset( $_POST['ajax'] ) ) {
        // connect to mysql
        $conn = mysqli_connect( $_ENV['DB_HOST'], $_ENV['DB_USER'], $_ENV['DB_USER_PASS'], $_ENV['DB_NAME'] );
        
        if ( $conn ) {
            $query = "INSERT INTO high_score (map, player, wave, score) VALUES ('{$_POST['map']}', '{$_POST['player']}', {$_POST['wave']}, {$_POST['score']})";
            mysqli_query( $conn, $query );
            echo 'ok';
        }
        else {
            echo 'error';
        }

        exit();
    }
    
    echo 'error';
    
    