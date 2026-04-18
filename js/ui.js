export function renderTasks(tasks, taskListEl, filterValue, sortValue, onDelete, onEdit) {
    taskListEl.innerHTML = '';

    // 1. Filtrar
    let filteredTasks = tasks.filter(task => {
        if (filterValue === 'all') return true;
        return task.status === filterValue;
    });

    // 2. Ordenar por fecha de creación
    filteredTasks.sort((a, b) => {
        const dateA = new Date(a.created_at).getTime();
        const dateB = new Date(b.created_at).getTime();
        return sortValue === 'asc' ? dateA - dateB : dateB - dateA;
    });

    // 3. Renderizar
    if (filteredTasks.length === 0) {
        taskListEl.innerHTML = '<p class="empty-msg">No hay tareas registradas.</p>';
        return;
    }

    filteredTasks.forEach(task => {
        const taskEl = document.createElement('div');
        
        // Map status classes
        let statusClass = 'status-pendiente';
        let badgeClass = 'badge-pendiente';
        if (task.status === 'en progreso') {
            statusClass = 'status-progreso';
            badgeClass = 'badge-progreso';
        } else if (task.status === 'completada') {
            statusClass = 'status-completada';
            badgeClass = 'badge-completada';
        }

        taskEl.className = `task-item ${statusClass}`;
        
        const createdDate = new Date(task.created_at).toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' });
        
        let dueDateText = 'Sin límite';
        if (task.due_date && task.due_date !== '0000-00-00') {
             const parts = task.due_date.split('-');
             dueDateText = `${parts[2]}/${parts[1]}/${parts[0]}`;
        }

        taskEl.innerHTML = `
            <div class="task-info">
                <h3>${task.title}</h3>
                <p>${task.description || '<i>Sin descripción</i>'}</p>
                <div class="task-meta">
                    <span class="status-badge ${badgeClass}">${task.status}</span>
                    <span>📅 Límite: ${dueDateText}</span>
                    <span style="color: rgba(255,255,255,0.4); font-size: 0.8rem;">(Creado: ${createdDate})</span>
                </div>
            </div>
            <div class="actions">
                <button class="btn-edit" data-id="${task.id}">Editar</button>
                <button class="btn-delete" data-id="${task.id}">Eliminar</button>
            </div>
        `;

        // Event listeners
        const btnDelete = taskEl.querySelector('.btn-delete');
        btnDelete.addEventListener('click', () => {
            if (confirm('¿Estás seguro de que deseas eliminar esta tarea de la base de datos?')) {
                taskEl.style.opacity = '0.5';
                onDelete(task.id, taskEl);
            }
        });

        const btnEdit = taskEl.querySelector('.btn-edit');
        btnEdit.addEventListener('click', () => {
            onEdit(task);
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });

        taskListEl.appendChild(taskEl);
    });
}
