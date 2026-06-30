const API_URL = "https://hss4i2k2mkvwobn62cbkl3i4i40tello.lambda-url.us-east-1.on.aws";

let tasks = [];

window.onload = getTasks;

async function getTasks(){
    const response = await fetch(API_URL);
    tasks = await response.json();
    displayTasks();
}

async function addTask(){
    const title = document.getElementById("taskInput").value;
    const category = document.getElementById("categoryInput").value;
    const priority = document.getElementById("priorityInput").value;

    if(title.trim() === ""){
        alert("Please enter a task title");
        return;
    }

    await fetch(API_URL, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            title,
            category,
            priority
        })
    });

    document.getElementById("taskInput").value = "";
    getTasks();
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
                <button onclick="markCompleted('${task.taskId}')">Mark Completed</button>
                <button onclick="deleteTask('${task.taskId}')">Delete</button>
            </div>
        `;

        taskList.appendChild(div);
    });
}

async function markCompleted(taskId){
    await fetch(API_URL, {
        method: "PUT",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            taskId,
            status: "Completed"
        })
    });

    getTasks();
}

async function deleteTask(taskId){
    await fetch(API_URL, {
        method: "DELETE",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            taskId
        })
    });

    getTasks();
}