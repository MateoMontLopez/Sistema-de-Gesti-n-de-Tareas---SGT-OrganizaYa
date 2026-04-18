const API_URL = 'api/tasks.php';

export async function fetchTasksAPI() {
    const response = await fetch(API_URL);
    if (!response.ok) {
        throw new Error("Error de conexión al obtener tareas.");
    }
    return await response.json();
}

export async function createTaskAPI(payload) {
    const response = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    });
    const data = await response.json();
    if (!response.ok) {
        throw new Error(data.message || "Error al crear la tarea.");
    }
    return data;
}

export async function updateTaskAPI(payload) {
    const response = await fetch(API_URL, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    });
    const data = await response.json();
    if (!response.ok) {
        throw new Error(data.message || "Error al actualizar la tarea.");
    }
    return data;
}

export async function deleteTaskAPI(id) {
    const response = await fetch(API_URL, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id })
    });
    const data = await response.json();
    if (!response.ok) {
        throw new Error(data.message || "Error al eliminar la tarea.");
    }
    return data;
}
