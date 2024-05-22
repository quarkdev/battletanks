<?php
    require '../vendor/autoload.php';

    $dotenv = Dotenv\Dotenv::createImmutable( __DIR__ . '/..' );
    $dotenv->load();

    // check for ajax
    if ( isset( $_POST['ajax'] ) ) {
        // connect to db
        $conn_string = "host={$_ENV['DB_HOST']} port={$_ENV['DB_PORT']} dbname={$_ENV['DB_NAME']} user={$_ENV['DB_USER']} password={$_ENV['DB_USER_PASS']} sslmode=require";
        $conn = pg_connect($conn_string);
        
        if ( $conn ) {
            $query = "INSERT INTO high_score (map, player, wave, score) VALUES ('{$_POST['map']}', '{$_POST['player']}', {$_POST['wave']}, {$_POST['score']})";
            pg_query($conn, $query);
            echo 'ok';
        }
        else {
            echo 'error';
        }

        exit();
    }
    
    echo 'error';
    
    