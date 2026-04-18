<?php
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");
header("Access-Control-Max-Age: 3600");
header("Access-Control-Allow-Headers: Content-Type, Access-Control-Allow-Headers, Authorization, X-Requested-With");

// Handle preflight requests
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

include_once 'db.php';

$database = new Database();
$db = $database->getConnection();

$method = $_SERVER['REQUEST_METHOD'];

// Helper function for validation
function validateTaskData($data) {
    if (empty($data->title) || trim($data->title) === '') {
        return "El título es obligatorio.";
    }
    if (strlen($data->title) > 255) {
        return "El título excede el límite de 255 caracteres.";
    }
    if (!empty($data->due_date)) {
        $date = DateTime::createFromFormat('Y-m-d', $data->due_date);
        if (!$date || $date->format('Y-m-d') !== $data->due_date) {
            return "El formato de la fecha límite no es válido (Debe ser YYYY-MM-DD).";
        }
    }
    return null; // No errors
}

switch($method) {
    case 'GET':
        $query = "SELECT id, title, description, status, created_at, due_date FROM tasks ORDER BY created_at DESC";
        $stmt = $db->prepare($query);
        $stmt->execute();

        $tasks_arr = array();
        while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
            array_push($tasks_arr, $row);
        }

        echo json_encode($tasks_arr);
        break;

    case 'POST':
        $data = json_decode(file_get_contents("php://input"));

        $validationError = validateTaskData($data);
        if ($validationError) {
            http_response_code(400); // Bad request
            echo json_encode(array("message" => $validationError));
            break;
        }

        $query = "INSERT INTO tasks (title, description, status, due_date) VALUES (:title, :description, :status, :due_date)";
        $stmt = $db->prepare($query);

        // sanitize
        $title = htmlspecialchars(strip_tags($data->title));
        $description = isset($data->description) ? htmlspecialchars(strip_tags($data->description)) : null;
        $status = isset($data->status) ? htmlspecialchars(strip_tags($data->status)) : 'pendiente';
        $due_date = !empty($data->due_date) ? htmlspecialchars(strip_tags($data->due_date)) : null;

        $stmt->bindParam(":title", $title);
        $stmt->bindParam(":description", $description);
        $stmt->bindParam(":status", $status);
        $stmt->bindParam(":due_date", $due_date);

        if($stmt->execute()) {
            http_response_code(201); // Created
            $id = $db->lastInsertId();
            $query_fetch = "SELECT * FROM tasks WHERE id = :id";
            $stmt_fetch = $db->prepare($query_fetch);
            $stmt_fetch->bindParam(":id", $id);
            $stmt_fetch->execute();
            $new_task = $stmt_fetch->fetch(PDO::FETCH_ASSOC);

            echo json_encode(array("message" => "Tarea creada.", "task" => $new_task));
        } else {
            http_response_code(503); // Service unavailable
            echo json_encode(array("message" => "Incapaz de crear la tarea. Inténtelo más tarde."));
        }
        break;

    case 'PUT':
        $data = json_decode(file_get_contents("php://input"));

        if (empty($data->id)) {
            http_response_code(400);
            echo json_encode(array("message" => "ID de tarea requerido para actualizar."));
            break;
        }

        $validationError = validateTaskData($data);
        if ($validationError) {
            http_response_code(400); // Bad request
            echo json_encode(array("message" => $validationError));
            break;
        }

        $query = "UPDATE tasks SET title = :title, description = :description, status = :status, due_date = :due_date WHERE id = :id";
        $stmt = $db->prepare($query);

        $id = htmlspecialchars(strip_tags($data->id));
        $title = htmlspecialchars(strip_tags($data->title));
        $description = isset($data->description) ? htmlspecialchars(strip_tags($data->description)) : null;
        $status = isset($data->status) ? htmlspecialchars(strip_tags($data->status)) : 'pendiente';
        $due_date = !empty($data->due_date) ? htmlspecialchars(strip_tags($data->due_date)) : null;

        $stmt->bindParam(":id", $id);
        $stmt->bindParam(":title", $title);
        $stmt->bindParam(":description", $description);
        $stmt->bindParam(":status", $status);
        $stmt->bindParam(":due_date", $due_date);

        if($stmt->execute()) {
            http_response_code(200);
            echo json_encode(array("message" => "Tarea actualizada."));
        } else {
            http_response_code(503);
            echo json_encode(array("message" => "Incapaz de actualizar la tarea."));
        }
        break;

    case 'DELETE':
        $data = json_decode(file_get_contents("php://input"));
        
        if(!empty($data->id)) {
            $query = "DELETE FROM tasks WHERE id = :id";
            $stmt = $db->prepare($query);
            $id = htmlspecialchars(strip_tags($data->id));
            $stmt->bindParam(":id", $id);

            if($stmt->execute()) {
                http_response_code(200);
                echo json_encode(array("message" => "Tarea eliminada."));
            } else {
                http_response_code(503);
                echo json_encode(array("message" => "Incapaz de eliminar la tarea."));
            }
        } else {
            http_response_code(400);
            echo json_encode(array("message" => "Falta el ID de la tarea a eliminar."));
        }
        break;

    default:
        http_response_code(405); // Method not allowed
        echo json_encode(array("message" => "Método no permitido"));
        break;
}
?>
