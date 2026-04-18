import { fetchTasksAPI, createTaskAPI, updateTaskAPI, deleteTaskAPI } from './api.js';
import { renderTasks } from './ui.js';
import { showToast } from './notifications.js';

let tasks = [];
let editingId = null;

const form = document.getElementById('todo-form');
const taskListEl = document.getElementById('task-list');
const filterStatus = document.getElementById('filter-status');
const submitBtn = form.querySelector('button[type="submit"]');
const sortSelect = document.getElementById('sort-date');

// Frontend Validation Function
function validateTaskInput(title, dueDate) {
    if (!title || title.trim() === '') {
        return "El título de la tarea es obligatorio.";
    }
    if (title.length > 255) {
        return "El título es demasiado largo (máximo 255 caracteres).";
    }
    if (dueDate) {
        const selectedDate = new Date(dueDate);
        if (isNaN(selectedDate.getTime())) {
            return "El formato de fecha no es válido.";
        }
    }
    return null; // No errors
}

async function loadTasks() {
    try {
        tasks = await fetchTasksAPI();
        renderTasks(tasks, taskListEl, filterStatus.value, sortSelect.value, handleDelete, handleEdit);
    } catch (error) {
        taskListEl.innerHTML = `<p class="empty-msg" style="color: #fb7185;">${error.message}</p>`;
        showToast(error.message, 'error');
    }
}

async function handleDelete(id, taskEl) {
    try {
        await deleteTaskAPI(id);
        showToast('Tarea eliminada con éxito', 'success');
        taskEl.style.opacity = '0';
        taskEl.style.transform = 'scale(0.95)';
        setTimeout(() => {
            loadTasks();
        }, 300);
    } catch (error) {
        showToast(error.message, 'error');
        taskEl.style.opacity = '1';
    }
}

function handleEdit(task) {
    document.getElementById('title').value = task.title;
    document.getElementById('description').value = task.description;
    document.getElementById('status').value = task.status;
    document.getElementById('due_date').value = (task.due_date && task.due_date !== '0000-00-00') ? task.due_date : '';
    
    editingId = task.id;
    submitBtn.textContent = 'Actualizar Tarea';
}

form.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const title = document.getElementById('title').value.trim();
    const description = document.getElementById('description').value.trim();
    const status = document.getElementById('status').value;
    const due_date = document.getElementById('due_date').value;

    const validationError = validateTaskInput(title, due_date);
    if (validationError) {
        showToast(validationError, 'error');
        return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Guardando...';

    try {
        if (editingId) {
            await updateTaskAPI({ id: editingId, title, description, status, due_date });
            showToast('Tarea actualizada correctamente', 'success');
            editingId = null;
        } else {
            await createTaskAPI({ title, description, status, due_date });
            showToast('Nueva tarea creada', 'success');
        }
        
        await loadTasks();
        form.reset();
        submitBtn.textContent = 'Guardar Tarea';
    } catch (error) {
        showToast(error.message, 'error');
        if (!editingId) submitBtn.textContent = 'Guardar Tarea';
        else submitBtn.textContent = 'Actualizar Tarea';
    } finally {
        submitBtn.disabled = false;
    }
});

filterStatus.addEventListener('change', () => renderTasks(tasks, taskListEl, filterStatus.value, sortSelect.value, handleDelete, handleEdit));
sortSelect.addEventListener('change', () => renderTasks(tasks, taskListEl, filterStatus.value, sortSelect.value, handleDelete, handleEdit));

// Init
document.addEventListener('DOMContentLoaded', () => {
    loadTasks();
});
