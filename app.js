document.addEventListener("DOMContentLoaded", () => {
  let todos = JSON.parse(localStorage.getItem("todos")) || [];
  let currentFilter = "all";
  let currentSearch = "";
  let draggedElement = null;

  const todoInput = document.getElementById("todo-input");
  const dueInput = document.getElementById("due-input");
  const searchInput = document.getElementById("search-input");
  const addBtn = document.getElementById("add-btn");
  const todoList = document.getElementById("todo-list");
  const emptyMessage = document.getElementById("empty-message");
  const filterButtons = document.querySelectorAll(".filters button");

  function saveTodos() {
    localStorage.setItem("todos", JSON.stringify(todos));
  }

  function finishEdit(id, li) {
    const editInput = li.querySelector('.edit-input');
    const newText = editInput.value.trim();

    if (!newText) {
      alert("내용을 입력해주세요.");
      editInput.focus();
      return;
    }

    todos = todos.map(t => (t.id === id ? { ...t, text: newText } : t));
    saveTodos();
    renderTodos();
  }

  function startEdit(id, li) {
    const todo = todos.find(t => t.id === id);
    if (!todo) return renderTodos();

    li.innerHTML = '';
    li.classList.add('editing');
    li.draggable = false;

    const editInput = document.createElement('input');
    editInput.type = 'text';
    editInput.value = todo.text;
    editInput.className = 'edit-input';
    li.appendChild(editInput);
    editInput.focus();

    li.append(
      createBtn("저장", () => finishEdit(id, li), "btn-save"),
      createBtn("취소", () => renderTodos(), "btn-cancel")
    );

    editInput.addEventListener("keydown", e => {
      if (e.key === "Enter") finishEdit(id, li);
    });
  }

  function getDaysUntilDue(dueDate) {
    if (!dueDate) return null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const due = new Date(dueDate);
    due.setHours(0, 0, 0, 0);
    const diffTime = due - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  }

  function formatDueDate(dueDate) {
    if (!dueDate) return '';
    const daysUntil = getDaysUntilDue(dueDate);
    const date = new Date(dueDate);
    const formatted = `${date.getMonth() + 1}/${date.getDate()}`;
    
    if (daysUntil < 0) {
      return `📅 ${formatted} (${Math.abs(daysUntil)}일 초과)`;
    } else if (daysUntil === 0) {
      return `📅 ${formatted} (오늘)`;
    } else if (daysUntil <= 3) {
      return `📅 ${formatted} (${daysUntil}일 남음)`;
    } else {
      return `📅 ${formatted}`;
    }
  }

  function renderTodos() {
    todoList.innerHTML = "";

    const filtered = todos
      .filter(todo => {
        if (currentFilter === "completed") return todo.completed;
        if (currentFilter === "active") return todo.active && !todo.completed;
        return true;
      })
      .filter(todo => {
        if (!currentSearch) return true;
        return todo.text.toLowerCase().includes(currentSearch.toLowerCase());
      });

    emptyMessage.style.display = filtered.length === 0 ? "block" : "none";

    filtered.forEach(todo => {
      const li = document.createElement("li");
      li.className = "todo-item";
      li.draggable = true;
      li.dataset.id = todo.id;

      if (todo.completed) li.classList.add("completed");
      if (todo.active && !todo.completed) li.classList.add("active");

      // 마감일 하이라이트
      if (todo.dueDate && !todo.completed) {
        const daysUntil = getDaysUntilDue(todo.dueDate);
        if (daysUntil < 0) {
          li.classList.add("overdue");
        } else if (daysUntil <= 3) {
          li.classList.add("warning");
        }
      }

      // 드래그 핸들
      const dragHandle = document.createElement("span");
      dragHandle.className = "drag-handle";
      dragHandle.textContent = "☰";
      li.appendChild(dragHandle);

      // 콘텐츠 영역
      const contentDiv = document.createElement("div");
      contentDiv.className = "todo-content";

      const text = document.createElement("div");
      text.textContent = todo.text;
      text.className = "todo-text";
      contentDiv.appendChild(text);

      if (todo.dueDate) {
        const dueDate = document.createElement("div");
        dueDate.className = "todo-due-date";
        dueDate.textContent = formatDueDate(todo.dueDate);
        contentDiv.appendChild(dueDate);
      }

      li.appendChild(contentDiv);

      // 드래그 이벤트
      li.addEventListener("dragstart", handleDragStart);
      li.addEventListener("dragend", handleDragEnd);
      li.addEventListener("dragover", handleDragOver);
      li.addEventListener("drop", handleDrop);
      li.addEventListener("dragleave", handleDragLeave);

      li.appendChild(createBtn("수정", () => startEdit(todo.id, li), "btn-edit"));

      if (currentFilter === "all") {
        if (!todo.completed) {
          li.append(
            createBtn("진행중", () => setActive(todo.id, li), "btn-active"),
            createBtn("완료", () => setCompleted(todo.id, li), "btn-complete"),
            createBtn("삭제", () => deleteTodo(todo.id, li), "btn-delete")
          );
        } else {
          li.append(
            createBtn("미진행", () => setInactive(todo.id, li), "btn-inactive"),
            createBtn("삭제", () => deleteTodo(todo.id, li), "btn-delete")
          );
        }
      } else if (currentFilter === "active") {
        li.append(
          createBtn("미진행", () => setInactive(todo.id, li), "btn-inactive"),
          createBtn("완료", () => setCompleted(todo.id, li), "btn-complete"),
          createBtn("삭제", () => deleteTodo(todo.id, li), "btn-delete")
        );
      } else {
        li.append(
          createBtn("미진행", () => setInactive(todo.id, li), "btn-inactive"),
          createBtn("삭제", () => deleteTodo(todo.id, li), "btn-delete")
        );
      }

      todoList.appendChild(li);
    });
  }

  // 드래그 앤 드롭 핸들러
  function handleDragStart(e) {
    draggedElement = this;
    this.classList.add("dragging");
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/html", this.innerHTML);
  }

  function handleDragEnd(e) {
    this.classList.remove("dragging");
    document.querySelectorAll(".todo-item").forEach(item => {
      item.classList.remove("drag-over");
    });
  }

  function handleDragOver(e) {
    if (e.preventDefault) {
      e.preventDefault();
    }
    e.dataTransfer.dropEffect = "move";

    if (this !== draggedElement) {
      this.classList.add("drag-over");
    }
    return false;
  }

  function handleDragLeave(e) {
    this.classList.remove("drag-over");
  }

  function handleDrop(e) {
    if (e.stopPropagation) {
      e.stopPropagation();
    }

    if (draggedElement !== this) {
      const draggedId = parseInt(draggedElement.dataset.id);
      const droppedId = parseInt(this.dataset.id);

      const draggedIndex = todos.findIndex(t => t.id === draggedId);
      const droppedIndex = todos.findIndex(t => t.id === droppedId);

      // 배열 재정렬
      const [removed] = todos.splice(draggedIndex, 1);
      todos.splice(droppedIndex, 0, removed);

      saveTodos();
      renderTodos();
    }

    this.classList.remove("drag-over");
    return false;
  }

  function createBtn(text, handler, className = "") {
    const btn = document.createElement("button");
    btn.textContent = text;
    btn.onclick = handler;
    if (className) btn.className = className;
    return btn;
  }

  function addTodo() {
    const text = todoInput.value.trim();
    if (!text) return;

    const dueDate = dueInput.value || null;

    todos.push({ 
      id: Date.now(), 
      text, 
      completed: false, 
      active: false,
      dueDate: dueDate
    });
    
    todoInput.value = "";
    dueInput.value = "";
    saveTodos();
    renderTodos();
  }

  function setActive(id, element) {
    fadeOut(element, () => {
      todos = todos.map(t => t.id === id ? { ...t, active: true, completed: false } : t);
      saveTodos();
      renderTodos();
    });
  }

  function setCompleted(id, element) {
    fadeOut(element, () => {
      todos = todos.map(t => t.id === id ? { ...t, completed: true } : t);
      saveTodos();
      renderTodos();
    });
  }

  function setInactive(id, element) {
    fadeOut(element, () => {
      todos = todos.map(t => t.id === id ? { ...t, completed: false, active: false } : t);
      saveTodos();
      renderTodos();
    });
  }

  function deleteTodo(id, element) {
    fadeOut(element, () => {
      todos = todos.filter(t => t.id !== id);
      saveTodos();
      renderTodos();
    });
  }

  function fadeOut(element, callback) {
    element.classList.add("fade-out");
    setTimeout(callback, 300);
  }

  function updateFilterUI() {
    filterButtons.forEach(btn => {
      btn.classList.toggle("active", btn.dataset.filter === currentFilter);
    });
  }

  addBtn.onclick = addTodo;

  todoInput.addEventListener("keydown", e => {
    if (e.key === "Enter") addTodo();
  });

  searchInput.addEventListener("input", e => {
    currentSearch = e.target.value.trim();
    renderTodos();
  });

  filterButtons.forEach(btn => {
    btn.onclick = () => {
      currentFilter = btn.dataset.filter;
      updateFilterUI();
      renderTodos();
    };
  });

  updateFilterUI();
  renderTodos();
});