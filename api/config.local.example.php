<?php
// LOCAL ONLY. Copy this file to config.local.php (same folder) and edit it.
// config.local.php is ignored by git, so your local password never reaches GitHub.
// On the server, a different config is provided automatically.
return [
    "db" => [
        "host" => "127.0.0.1",
        "user" => "root",
        "pass" => "",
        "name" => "lamiglumina_db",
        "port" => 3306,
    ]
];
