const API_URL =
    "https://hss4i2k2mkvwobn62cbkl3i4i40tello.lambda-url.us-east-1.on.aws";

let tasks = [];

window.onload = getTasks;

async function getTasks() {
    try {
        const response = await fetch(API_URL);

        if (!response.ok) {
            throw new Error("Unable to retrieve tasks.");
        }

        tasks = await response.json();
        displayTasks();
    } catch (error) {
        console.error(error);
        document.getElementById("taskList").innerHTML =
            "<p>Unable to load tasks. Please try again.</p>";
    }
}

async function addTask() {
    const titleInput = document.getElementById("taskInput");
    const categoryInput = document.getElementById("categoryInput");
    const priorityInput = document.getElementById("priorityInput");
    const fileInput = document.getElementById("fileInput");
    const fileStatus = document.getElementById("fileStatus");

    const title = titleInput.value.trim();
    const category = categoryInput.value;
    const priority = priorityInput.value;
    const file = fileInput.files[0];

    if (title === "") {
        alert("Please enter a task title.");
        return;
    }

    let attachment = null;

    if (file) {
        const allowedTypes = [
            "application/pdf",
            "image/png",
            "image/jpeg"
        ];

        const maximumFileSize = 3 * 1024 * 1024;

        if (!allowedTypes.includes(file.type)) {
            alert("Only PDF, PNG, JPG and JPEG files are allowed.");
            return;
        }

        if (file.size > maximumFileSize) {
            alert("The selected file must not exceed 3 MB.");
            return;
        }

        fileStatus.textContent = "Preparing file for upload...";

        const base64Data = await convertFileToBase64(file);

        attachment = {
            fileName: file.name,
            fileType: file.type,
            fileData: base64Data
        };
    }

    try {
        fileStatus.textContent = file
            ? "Uploading task and attachment..."
            : "Creating task...";

        const response = await fetch(API_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                title,
                category,
                priority,
                attachment
            })
        });

        if (!response.ok) {
            const errorResponse = await response.json().catch(() => ({}));

            throw new Error(
                errorResponse.message || "Task creation failed."
            );
        }

        titleInput.value = "";
        fileInput.value = "";
        fileStatus.textContent = "Task created successfully.";

        await getTasks();

        setTimeout(() => {
            fileStatus.textContent = "";
        }, 3000);
    } catch (error) {
        console.error(error);
        fileStatus.textContent = `Error: ${error.message}`;
    }
}

function convertFileToBase64(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();

        reader.onload = () => {
            const result = reader.result;
            const base64Data = result.split(",")[1];
            resolve(base64Data);
        };

        reader.onerror = () => {
            reject(new Error("The selected file could not be read."));
        };

        reader.readAsDataURL(file);
    });
}

function displayTasks() {
    const taskList = document.getElementById("taskList");
    const filter = document.getElementById("filterCategory").value;

    taskList.innerHTML = "";

    const filteredTasks =
        filter === "All"
            ? tasks
            : tasks.filter(task => task.category === filter);

    if (filteredTasks.length === 0) {
        taskList.innerHTML = "<p>No tasks available.</p>";
        return;
    }

    filteredTasks.forEach(task => {
        const div = document.createElement("div");
        div.className = "task-card";

        const attachmentSection = task.fileUrl
            ? `
                <p class="attachment">
                    <strong>Attachment:</strong>
                    <a
                        href="${task.fileUrl}"
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        ${task.fileName || "Open attached file"}
                    </a>
                </p>
            `
            : "";

        div.innerHTML = `
            <h3 class="${task.status === "Completed" ? "completed" : ""}">
                ${escapeHtml(task.title)}
            </h3>

            <span class="badge">
                Category: ${escapeHtml(task.category)}
            </span>

            <span class="badge">
                Priority: ${escapeHtml(task.priority)}
            </span>

            <span class="badge">
                Status: ${escapeHtml(task.status)}
            </span>

            ${attachmentSection}

            <div class="actions">
                <button onclick="markCompleted('${task.taskId}')">
                    Mark Completed
                </button>

                <button onclick="deleteTask('${task.taskId}')">
                    Delete
                </button>
            </div>
        `;

        taskList.appendChild(div);
    });
}

async function markCompleted(taskId) {
    try {
        const response = await fetch(API_URL, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                taskId,
                status: "Completed"
            })
        });

        if (!response.ok) {
            throw new Error("Unable to update the task.");
        }

        await getTasks();
    } catch (error) {
        console.error(error);
        alert(error.message);
    }
}

async function deleteTask(taskId) {
    const shouldDelete = confirm(
        "Are you sure you want to delete this task?"
    );

    if (!shouldDelete) {
        return;
    }

    try {
        const response = await fetch(API_URL, {
            method: "DELETE",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                taskId
            })
        });

        if (!response.ok) {
            throw new Error("Unable to delete the task.");
        }

        await getTasks();
    } catch (error) {
        console.error(error);
        alert(error.message);
    }
}

function escapeHtml(value) {
    const div = document.createElement("div");
    div.textContent = value ?? "";
    return div.innerHTML;
}