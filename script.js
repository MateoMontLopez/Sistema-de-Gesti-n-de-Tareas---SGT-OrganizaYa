document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('todo-form');
    const taskList = document.getElementById('task-list');
    const filterStatus = document.getElementById('filter-status');
    const submitBtn = form.querySelector('button[type="submit"]');
    
    // API Endpoint
    const API_URL = 'api/tasks.php';

    // Agregamos dinámicamente el selector de ordenamiento
    const filtersContainer = document.querySelector('.filters');
    const sortSelect = document.createElement('select');
    sortSelect.id = 'sort-date';
    sortSelect.className = 'filter-select';
    sortSelect.innerHTML = `
        <option value="desc">Más recientes</option>
        <option value="asc">Más antiguas</option>
    `;
    filtersContainer.appendChild(sortSelect);

    let tasks = [];
    let editingId = null;

    // Función principal para obtener tareas desde la Base de Datos (MySQL vía PHP)
    async function fetchTasks() {
        try {
            const response = await fetch(API_URL);
            if (!response.ok) throw new Error("Error al obtener tareas");
            tasks = await response.json();
            renderTasks();
        } catch (error) {
            console.error("Error Fetch:", error);
            taskList.innerHTML = `<p class="empty-msg" style="color: #fb7185;">Error de conexión con el servidor. Verifica que XAMPP esté corriendo.</p>`;
        }
    }

    // Función para Renderizar
    function renderTasks() {
        taskList.innerHTML = '';
        const filterValue = filterStatus.value;
        const sortValue = sortSelect.value;

        // 1. Filtrar en el Frontend (para mantener rapidez)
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
            taskList.innerHTML = '<p class="empty-msg">No hay tareas registradas en la base de datos.</p>';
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
            // Handle due_date that comes from database (YYYY-MM-DD or null)
            let dueDateText = 'Sin límite';
            if (task.due_date && task.due_date !== '0000-00-00') {
                 // Format manually to prevent timezone issues shifting the date backward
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
            taskList.appendChild(taskEl);
        });
    }

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const title = document.getElementById('title').value;
        const description = document.getElementById('description').value;
        const status = document.getElementById('status').value;
        const due_date = document.getElementById('due_date').value;

        submitBtn.disabled = true;
        submitBtn.textContent = 'Guardando...';

        try {
            if (editingId) {
                // UPDATE (PUT)
                const payload = { id: editingId, title, description, status, due_date };
                await fetch(API_URL, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });
                editingId = null;
                submitBtn.textContent = 'Guardar Tarea';
            } else {
                // CREATE (POST)
                const payload = { title, description, status, due_date };
                await fetch(API_URL, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });
            }
            
            // Recargar datos desde la BD
            await fetchTasks();
            form.reset();
        } catch (error) {
            console.error("Error al guardar:", error);
            alert("Error al guardar la tarea en la base de datos.");
        } finally {
            submitBtn.disabled = false;
            if(!editingId) submitBtn.textContent = 'Guardar Tarea';
        }
    });

    taskList.addEventListener('click', async (e) => {
        // Eliminar Tarea (DELETE)
        if (e.target.classList.contains('btn-delete')) {
            const id = e.target.getAttribute('data-id');
            if(confirm('¿Estás seguro de que deseas eliminar esta tarea de la base de datos?')) {
                const taskItem = e.target.closest('.task-item');
                taskItem.style.opacity = '0.5';
                
                try {
                    await fetch(API_URL, {
                        method: 'DELETE',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ id: id })
                    });
                    
                    // Pequeña animación de salida
                    taskItem.style.opacity = '0';
                    taskItem.style.transform = 'scale(0.95)';
                    setTimeout(() => {
                        fetchTasks(); // Recargar datos limpios
                    }, 300);
                } catch(error) {
                    console.error("Error eliminando:", error);
                    alert("Error eliminando la tarea.");
                    taskItem.style.opacity = '1'; // Restaurar si falla
                }
            }
        }

        // Editar Tarea (Llenar formulario)
        if (e.target.classList.contains('btn-edit')) {
            const id = e.target.getAttribute('data-id');
            // Como ya tenemos los datos cargados en 'tasks', podemos usar find
            const task = tasks.find(t => t.id == id); // == porque el ID de DOM es string y BD es int
            
            if (task) {
                document.getElementById('title').value = task.title;
                document.getElementById('description').value = task.description;
                document.getElementById('status').value = task.status;
                // Formato de fecha para el input type="date"
                document.getElementById('due_date').value = (task.due_date && task.due_date !== '0000-00-00') ? task.due_date : '';
                
                editingId = task.id;
                submitBtn.textContent = 'Actualizar Tarea';
                
                window.scrollTo({ top: 0, behavior: 'smooth' });
            }
        }
    });

    // Eventos de Filtrado y Ordenamiento
    filterStatus.addEventListener('change', renderTasks);
    sortSelect.addEventListener('change', renderTasks);

    // Cargar datos al iniciar la página
    fetchTasks();
});
