let tasks = [];

function addTask(){
    const title = document.getElementById("taskInput").value;
    const category = document.getElementById("categoryInput").value;
    const priority = document.getElementById("priorityInput").value;

    if(title.trim() === ""){
        alert("Please enter a task title");
        return;
    }

    const task = {
        id: Date.now(),
        title: title,
        category: category,
        priority: priority,
        status: "Pending"
    };

    tasks.push(task);
    document.getElementById("taskInput").value = "";

    displayTasks();
}

function displayTasks(){
    const taskList = document.getElementById("taskList");
    const filter = document.getElementById("filterCategory").value;

    taskList.innerHTML = "";

    const filteredTasks = filter === "All"
        ? tasks
        : tasks.filter(task => task.category === filter);

    if(filteredTasks.length === 0){
        taskList.innerHTML = "<p>No tasks available.</p>";
        return;
    }

    filteredTasks.forEach(task => {
        const div = document.createElement("div");
        div.className = "task-card";

        div.innerHTML = `
            <h3 class="${task.status === 'Completed' ? 'completed' : ''}">${task.title}</h3>
            <span class="badge">Category: ${task.category}</span>
            <span class="badge">Priority: ${task.priority}</span>
            <span class="badge">Status: ${task.status}</span>

            <div class="actions">
                <button onclick="markCompleted(${task.id})">Mark Completed</button>
                <button onclick="deleteTask(${task.id})">Delete</button>
            </div>
        `;

        taskList.appendChild(div);
    });
}

function markCompleted(id){
    tasks = tasks.map(task => {
        if(task.id === id){
            task.status = "Completed";
        }
        return task;
    });

    displayTasks();
}

function deleteTask(id){
    tasks = tasks.filter(task => task.id !== id);
    displayTasks();
}