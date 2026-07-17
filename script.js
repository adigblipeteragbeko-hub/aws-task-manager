const API_URL =
    "https://hss4i2k2mkvwobn62cbkl3i4i40tello.lambda-url.us-east-1.on.aws";

let tasks = [];
let statusChart = null;
let categoryChart = null;

window.onload = getTasks;

/* =========================================
   Retrieve Tasks from AWS
========================================= */

async function getTasks() {
    try {
        const response = await fetch(API_URL);

        if (!response.ok) {
            throw new Error("Unable to retrieve tasks.");
        }

        tasks = await response.json();

        displayTasks();
        updateDashboard();
    } catch (error) {
        console.error(error);

        document.getElementById("taskList").innerHTML =
            "<p>Unable to load tasks. Please try again.</p>";
    }
}

/* =========================================
   Create Task
========================================= */

async function addTask() {
    const titleInput = document.getElementById("taskInput");
    const categoryInput = document.getElementById("categoryInput");
    const priorityInput = document.getElementById("priorityInput");
    const dueDateInput = document.getElementById("dueDateInput");
    const reminderDateInput =
        document.getElementById("reminderDateInput");
    const sharedWithInput =
        document.getElementById("sharedWithInput");
    const fileInput = document.getElementById("fileInput");
    const fileStatus = document.getElementById("fileStatus");

    const title = titleInput.value.trim();
    const category = categoryInput.value;
    const priority = priorityInput.value;
    const dueDate = dueDateInput.value;
    const reminderDate = reminderDateInput.value;
    const sharedWith = sharedWithInput.value.trim();
    const file = fileInput.files[0];

    if (title === "") {
        alert("Please enter a task title.");
        return;
    }

    if (
        reminderDate &&
        dueDate &&
        new Date(reminderDate) >= new Date(dueDate)
    ) {
        alert("The reminder must be set before the due date.");
        return;
    }

    if (
        sharedWith &&
        !isValidEmail(sharedWith)
    ) {
        alert("Please enter a valid collaborator email address.");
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
            alert(
                "Only PDF, PNG, JPG and JPEG files are allowed."
            );
            return;
        }

        if (file.size > maximumFileSize) {
            alert(
                "The selected file must not exceed 3 MB."
            );
            return;
        }

        fileStatus.textContent =
            "Preparing file for upload...";

        try {
            const base64Data =
                await convertFileToBase64(file);

            attachment = {
                fileName: file.name,
                fileType: file.type,
                fileData: base64Data
            };
        } catch (error) {
            fileStatus.textContent = error.message;
            return;
        }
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
                dueDate: dueDate || null,
                reminderDate: reminderDate || null,
                sharedWith: sharedWith || null,
                attachment
            })
        });

        if (!response.ok) {
            const errorResponse =
                await response.json().catch(() => ({}));

            throw new Error(
                errorResponse.message ||
                "Task creation failed."
            );
        }

        titleInput.value = "";
        dueDateInput.value = "";
        reminderDateInput.value = "";
        sharedWithInput.value = "";
        fileInput.value = "";

        fileStatus.textContent =
            "Task created successfully.";

        await getTasks();

        setTimeout(() => {
            fileStatus.textContent = "";
        }, 3000);
    } catch (error) {
        console.error(error);

        fileStatus.textContent =
            `Error: ${error.message}`;
    }
}

/* =========================================
   Convert Attachment to Base64
========================================= */

function convertFileToBase64(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();

        reader.onload = () => {
            const result = reader.result;
            const base64Data = result.split(",")[1];

            resolve(base64Data);
        };

        reader.onerror = () => {
            reject(
                new Error(
                    "The selected file could not be read."
                )
            );
        };

        reader.readAsDataURL(file);
    });
}

/* =========================================
   Display Tasks
========================================= */

function displayTasks() {
    const taskList =
        document.getElementById("taskList");

    const filter =
        document.getElementById("filterCategory").value;

    taskList.innerHTML = "";

    const filteredTasks =
        filter === "All"
            ? tasks
            : tasks.filter(
                task => task.category === filter
            );

    if (filteredTasks.length === 0) {
        taskList.innerHTML =
            "<p>No tasks available.</p>";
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
                        href="${escapeAttribute(task.fileUrl)}"
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        ${escapeHtml(
                            task.fileName ||
                            "Open attached file"
                        )}
                    </a>
                </p>
            `
            : "";

        const dueDateSection = task.dueDate
            ? `
                <p>
                    <strong>Due date:</strong>
                    ${formatDate(task.dueDate)}
                </p>
            `
            : `
                <p>
                    <strong>Due date:</strong>
                    Not set
                </p>
            `;

        const reminderSection = task.reminderDate
            ? `
                <p>
                    <strong>Reminder:</strong>
                    ${formatDate(task.reminderDate)}
                </p>

                <p>
                    <strong>Reminder status:</strong>
                    ${escapeHtml(
                        task.reminderStatus ||
                        "Scheduled"
                    )}
                </p>
            `
            : `
                <p>
                    <strong>Reminder:</strong>
                    Not set
                </p>
            `;

        const collaborationSection = task.sharedWith
            ? `
                <p>
                    <strong>Shared with:</strong>
                    ${escapeHtml(task.sharedWith)}
                </p>
            `
            : `
                <p>
                    <strong>Shared with:</strong>
                    Not shared
                </p>
            `;

        const overdueBadge =
            isTaskOverdue(task)
                ? `
                    <span class="badge overdue-badge">
                        Overdue
                    </span>
                `
                : "";

        div.innerHTML = `
            <h3
                class="${
                    task.status === "Completed"
                        ? "completed"
                        : ""
                }"
            >
                ${escapeHtml(task.title)}
            </h3>

            <span class="badge">
                Category:
                ${escapeHtml(task.category)}
            </span>

            <span class="badge">
                Priority:
                ${escapeHtml(task.priority)}
            </span>

            <span class="badge">
                Status:
                ${escapeHtml(task.status)}
            </span>

            ${overdueBadge}

            ${dueDateSection}
            ${reminderSection}
            ${collaborationSection}
            ${attachmentSection}

            <div class="actions">
                ${
                    task.status !== "Completed"
                        ? `
                            <button
                                onclick="markCompleted(
                                    '${task.taskId}'
                                )"
                            >
                                Mark Completed
                            </button>
                        `
                        : ""
                }

                <button
                    onclick="deleteTask(
                        '${task.taskId}'
                    )"
                >
                    Delete
                </button>
            </div>
        `;

        taskList.appendChild(div);
    });
}

/* =========================================
   Update Task Status
========================================= */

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
            throw new Error(
                "Unable to update the task."
            );
        }

        await getTasks();
    } catch (error) {
        console.error(error);
        alert(error.message);
    }
}

/* =========================================
   Delete Task
========================================= */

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
            throw new Error(
                "Unable to delete the task."
            );
        }

        await getTasks();
    } catch (error) {
        console.error(error);
        alert(error.message);
    }
}

/* =========================================
   Dashboard Statistics
========================================= */

function updateDashboard() {
    const totalTasks = tasks.length;

    const completedTasks = tasks.filter(
        task => task.status === "Completed"
    ).length;

    const pendingTasks = tasks.filter(
        task => task.status !== "Completed"
    ).length;

    const completionRate =
        totalTasks === 0
            ? 0
            : Math.round(
                (completedTasks / totalTasks) * 100
            );

    document.getElementById("totalTasks").textContent =
        totalTasks;

    document.getElementById(
        "completedTasks"
    ).textContent = completedTasks;

    document.getElementById(
        "pendingTasks"
    ).textContent = pendingTasks;

    document.getElementById(
        "completionRate"
    ).textContent = `${completionRate}%`;

    updateStatusChart(
        completedTasks,
        pendingTasks
    );

    updateCategoryChart();
}

/* =========================================
   Status Chart
========================================= */

function updateStatusChart(
    completedTasks,
    pendingTasks
) {
    const chartCanvas =
        document.getElementById("statusChart");

    if (!chartCanvas) {
        return;
    }

    if (statusChart) {
        statusChart.destroy();
    }

    statusChart = new Chart(chartCanvas, {
        type: "doughnut",
        data: {
            labels: [
                "Completed",
                "Pending"
            ],
            datasets: [
                {
                    data: [
                        completedTasks,
                        pendingTasks
                    ]
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: "bottom"
                }
            }
        }
    });
}

/* =========================================
   Category Distribution Chart
========================================= */

function updateCategoryChart() {
    const chartCanvas =
        document.getElementById("categoryChart");

    if (!chartCanvas) {
        return;
    }

    const categoryDistribution =
        tasks.reduce((result, task) => {
            const category =
                task.category || "Uncategorized";

            result[category] =
                (result[category] || 0) + 1;

            return result;
        }, {});

    const categoryLabels =
        Object.keys(categoryDistribution);

    const categoryValues =
        Object.values(categoryDistribution);

    if (categoryChart) {
        categoryChart.destroy();
    }

    categoryChart = new Chart(chartCanvas, {
        type: "bar",
        data: {
            labels: categoryLabels,
            datasets: [
                {
                    label: "Number of Tasks",
                    data: categoryValues
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        precision: 0
                    }
                }
            },
            plugins: {
                legend: {
                    display: false
                }
            }
        }
    });
}

/* =========================================
   Helper Functions
========================================= */

function formatDate(value) {
    if (!value) {
        return "Not set";
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "Invalid date";
    }

    return date.toLocaleString();
}

function isTaskOverdue(task) {
    if (
        !task.dueDate ||
        task.status === "Completed"
    ) {
        return false;
    }

    return new Date(task.dueDate) < new Date();
}

function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
        email
    );
}

function escapeHtml(value) {
    const div = document.createElement("div");

    div.textContent = value ?? "";

    return div.innerHTML;
}

function escapeAttribute(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/"/g, "&quot;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
}