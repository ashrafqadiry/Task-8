"use strict";

// ---------- State ----------
let students = [];
let nextId = 1;
let editingId = null; // id currently being edited, or null
let deleteTargetId = null; // id pending delete confirmation

// ---------- DOM references ----------
const form = document.getElementById("registrationForm");
const recordIdInput = document.getElementById("recordId");

const fullNameInput = document.getElementById("fullName");
const emailInput = document.getElementById("email");
const phoneInput = document.getElementById("phone");
const courseNameInput = document.getElementById("courseName");

const fullNameError = document.getElementById("fullNameError");
const emailError = document.getElementById("emailError");
const phoneError = document.getElementById("phoneError");
const courseNameError = document.getElementById("courseNameError");

const submitBtn = document.getElementById("submitBtn");
const cancelEditBtn = document.getElementById("cancelEditBtn");
const formTitle = document.getElementById("formTitle");

const tableBody = document.getElementById("studentsTableBody");
const emptyState = document.getElementById("emptyState");
const studentCount = document.getElementById("studentCount");

const appToastEl = document.getElementById("appToast");
const appToastBody = document.getElementById("appToastBody");
const appToast = new bootstrap.Toast(appToastEl, { delay: 2500 });

const deleteModalEl = document.getElementById("deleteModal");
const deleteModal = new bootstrap.Modal(deleteModalEl);
const deleteStudentName = document.getElementById("deleteStudentName");
const confirmDeleteBtn = document.getElementById("confirmDeleteBtn");

// ---------- Validation rules ----------
const NAME_REGEX = /^[A-Za-z ]{3,50}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[0-9+\-\s()]{7,15}$/;

function validateField(input, errorEl, { regex, message, emptyMessage }) {
  const value = input.value.trim();

  if (value === "") {
    setInvalid(input, errorEl, emptyMessage);
    return false;
  }
  if (regex && !regex.test(value)) {
    setInvalid(input, errorEl, message);
    return false;
  }
  setValid(input, errorEl);
  return true;
}

function setInvalid(input, errorEl, message) {
  input.classList.add("is-invalid");
  input.classList.remove("is-valid");
  errorEl.textContent = message;
}

function setValid(input, errorEl) {
  input.classList.remove("is-invalid");
  input.classList.add("is-valid");
  errorEl.textContent = "";
}

function validateFullName() {
  return validateField(fullNameInput, fullNameError, {
    regex: NAME_REGEX,
    message: "Name must be 3-50 letters and spaces only.",
    emptyMessage: "Full name is required.",
  });
}

function validateEmail() {
  return validateField(emailInput, emailError, {
    regex: EMAIL_REGEX,
    message: "Enter a valid email address (e.g. name@example.com).",
    emptyMessage: "Email address is required.",
  });
}

function validatePhone() {
  return validateField(phoneInput, phoneError, {
    regex: PHONE_REGEX,
    message: "Enter a valid phone number (7-15 digits).",
    emptyMessage: "Phone number is required.",
  });
}

function validateCourseName() {
  return validateField(courseNameInput, courseNameError, {
    regex: /^.{2,60}$/,
    message: "Course name must be 2-60 characters.",
    emptyMessage: "Course name is required.",
  });
}

// Live validation as the user types/leaves a field
fullNameInput.addEventListener("input", validateFullName);
emailInput.addEventListener("input", validateEmail);
phoneInput.addEventListener("input", validatePhone);
courseNameInput.addEventListener("input", validateCourseName);

// ---------- Helpers ----------
function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

function showToast(message, variant = "success") {
  appToastEl.classList.remove("text-bg-success", "text-bg-danger");
  appToastEl.classList.add(
    variant === "success" ? "text-bg-success" : "text-bg-danger",
  );
  appToastBody.textContent = message;
  appToast.show();
}

function resetForm() {
  form.reset();
  [fullNameInput, emailInput, phoneInput, courseNameInput].forEach((el) => {
    el.classList.remove("is-invalid", "is-valid");
  });
  recordIdInput.value = "";
  editingId = null;
  submitBtn.innerHTML =
    '<i class="bi bi-check2-circle me-1"></i>Register Student';
  formTitle.innerHTML =
    '<i class="bi bi-person-plus-fill me-2"></i>New Registration';
  cancelEditBtn.classList.add("d-none");
  renderTable(); // clears any 'row-editing' highlight
}

// ---------- Rendering ----------
function renderTable() {
  tableBody.innerHTML = "";

  if (students.length === 0) {
    emptyState.style.display = "block";
  } else {
    emptyState.style.display = "none";
  }

  students.forEach((student, index) => {
    const tr = document.createElement("tr");
    if (student.id === editingId) {
      tr.classList.add("row-editing");
    }

    tr.innerHTML = `
      <td>${index + 1}</td>
      <td class="student-name-cell">${escapeHtml(student.fullName)}</td>
      <td class="student-email-cell">${escapeHtml(student.email)}</td>
      <td>${escapeHtml(student.phone)}</td>
      <td>${escapeHtml(student.courseName)}</td>
      <td class="text-center">
        <button class="btn action-btn edit-btn me-1" data-action="edit" data-id="${student.id}" title="Edit">
          <i class="bi bi-pencil-square"></i>
        </button>
        <button class="btn action-btn delete-btn" data-action="delete" data-id="${student.id}" title="Delete">
          <i class="bi bi-trash3-fill"></i>
        </button>
      </td>
    `;
    tableBody.appendChild(tr);
  });

  studentCount.textContent = students.length;
}

// ---------- Form submit (create / update) ----------
form.addEventListener("submit", function (e) {
  e.preventDefault();

  const isNameValid = validateFullName();
  const isEmailValid = validateEmail();
  const isPhoneValid = validatePhone();
  const isCourseValid = validateCourseName();

  if (!isNameValid || !isEmailValid || !isPhoneValid || !isCourseValid) {
    return; // stop submission, errors are already displayed
  }

  const studentData = {
    fullName: fullNameInput.value.trim(),
    email: emailInput.value.trim(),
    phone: phoneInput.value.trim(),
    courseName: courseNameInput.value.trim(),
  };

  if (editingId !== null) {
    // Update existing record
    const record = students.find((s) => s.id === editingId);
    if (record) {
      Object.assign(record, studentData);
      showToast("Student record updated.", "success");
    }
  } else {
    // Create new record
    students.push({ id: nextId++, ...studentData });
    showToast("Student registered successfully.", "success");
  }

  resetForm();
  renderTable();
});

// ---------- Cancel edit ----------
cancelEditBtn.addEventListener("click", function () {
  resetForm();
});

// ---------- Table actions (edit / delete) via event delegation ----------
tableBody.addEventListener("click", function (e) {
  const btn = e.target.closest("button[data-action]");
  if (!btn) return;

  const id = Number(btn.dataset.id);
  const action = btn.dataset.action;

  if (action === "edit") {
    startEdit(id);
  } else if (action === "delete") {
    requestDelete(id);
  }
});

function startEdit(id) {
  const student = students.find((s) => s.id === id);
  if (!student) return;

  editingId = id;
  recordIdInput.value = id;

  fullNameInput.value = student.fullName;
  emailInput.value = student.email;
  phoneInput.value = student.phone;
  courseNameInput.value = student.courseName;

  // Clear any leftover validation styling, form is valid by definition here
  [fullNameInput, emailInput, phoneInput, courseNameInput].forEach((el) => {
    el.classList.remove("is-invalid", "is-valid");
  });

  submitBtn.innerHTML =
    '<i class="bi bi-check2-circle me-1"></i>Update Student';
  formTitle.innerHTML =
    '<i class="bi bi-pencil-square me-2"></i>Edit Registration';
  cancelEditBtn.classList.remove("d-none");

  renderTable();
  fullNameInput.focus();
  fullNameInput.scrollIntoView({ behavior: "smooth", block: "center" });
}

function requestDelete(id) {
  const student = students.find((s) => s.id === id);
  if (!student) return;

  deleteTargetId = id;
  deleteStudentName.textContent = student.fullName;
  deleteModal.show();
}

confirmDeleteBtn.addEventListener("click", function () {
  if (deleteTargetId === null) return;

  const wasEditing = deleteTargetId === editingId;
  students = students.filter((s) => s.id !== deleteTargetId);

  if (wasEditing) {
    resetForm();
  }

  renderTable();
  showToast("Student record removed.", "danger");
  deleteTargetId = null;
  deleteModal.hide();
});

// ---------- Initial render ----------
renderTable();
