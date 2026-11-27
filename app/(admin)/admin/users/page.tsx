"use client";
import React, { useEffect, useState } from "react";
import { getUsers, addUser, updateUserRole, deactivateUser } from "@/lib/api";
import { getSession } from "@/lib/auth";
import { DataTable, Badge, Button, Modal, Input, Select, RoleGate } from "@/components/ui";
import type { Column } from "@/components/ui";
import type { User } from "@/lib/types";
import { formatDate, validateEmail, validatePassword } from "@/lib/utils";

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);

  const [newUser, setNewUser] = useState({ name: "", email: "", role: "analyst", password: "" });
  const [addErrors, setAddErrors] = useState<Record<string, string>>({});
  const [addLoading, setAddLoading] = useState(false);

  const currentSession = typeof window !== "undefined" ? getSession() : null;

  const load = () => {
    setLoading(true);
    getUsers()
      .then(u => setUsers(u))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const handleRoleChange = async (id: string, role: string) => {
    try {
      await updateUserRole(id, role as "admin" | "analyst");
      load();
    } catch {
      alert("Failed to update user role.");
    }
  };

  const handleDeactivate = async (u: User) => {
    if (!window.confirm(`Deactivate user "${u.name}"? They will no longer be able to log in.`)) return;
    try {
      await deactivateUser(u.id);
      load();
    } catch {
      alert("Failed to deactivate user.");
    }
  };

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!newUser.name.trim()) errs.name = "Full Name is required.";
    const emailErr = validateEmail(newUser.email);
    if (emailErr) errs.email = emailErr;
    const pwErr = validatePassword(newUser.password);
    if (pwErr) errs.password = pwErr;
    return errs;
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) { setAddErrors(errs); return; }
    setAddErrors({});
    setAddLoading(true);
    try {
      await addUser({
        name: newUser.name.trim(),
        email: newUser.email.trim(),
        username: newUser.email.trim(),
        role: newUser.role as "admin" | "analyst",
        password: newUser.password,
      });
      setShowAdd(false);
      setNewUser({ name: "", email: "", role: "analyst", password: "" });
      load();
    } catch {
      alert("Failed to add user.");
    } finally {
      setAddLoading(false);
    }
  };

  const columns: Column<User>[] = [
    {
      key: "name",
      header: "Name",
      render: u => (
        <span style={{ fontSize: "0.85rem", fontWeight: 500, color: "var(--color-text)", textAlign: "left", display: "block" }}>
          {u.name}
        </span>
      ),
    },
    {
      key: "email",
      header: "Email / Username",
      render: u => (
        <span style={{ fontSize: "0.78rem", color: "var(--color-text-muted)", display: "block" }}>
          {u.email}
          <br />
          <span style={{ fontSize: "0.72rem" }}>@{u.username}</span>
        </span>
      ),
    },
    {
      key: "role",
      header: "Role",
      width: "110px",
      render: u => <Badge variant={u.role} />,
    },
    {
      key: "status",
      header: "Status",
      width: "90px",
      render: u => (
        <span style={{ fontSize: "0.78rem", fontWeight: 600, color: u.active ? "#22C55E" : "var(--color-text-muted)" }}>
          {u.active ? "Active" : "Inactive"}
        </span>
      ),
    },
    {
      key: "createdAt",
      header: "Joined",
      render: u => (
        <span style={{ fontSize: "0.78rem", color: "var(--color-text-muted)" }}>
          {formatDate(u.createdAt)}
        </span>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      width: "220px",
      render: u => (
        <div style={{ display: "flex", gap: 8, justifyContent: "center", alignItems: "center" }}>
          <select
            value={u.role}
            onChange={e => handleRoleChange(u.id, e.target.value)}
            disabled={currentSession?.userId === u.id}
            title={currentSession?.userId === u.id ? "You cannot change your own role." : "Change role"}
            style={{
              padding: "4px 8px", fontSize: "0.8rem",
              backgroundColor: "var(--color-surface-inset)",
              color: "var(--color-text)",
              border: "1px solid var(--color-border)",
              borderRadius: 8, cursor: "pointer",
            }}
          >
            <option value="admin">Admin</option>
            <option value="analyst">Analyst</option>
          </select>
          <Button
            variant="ghost"
            onClick={() => handleDeactivate(u)}
            disabled={!u.active || currentSession?.userId === u.id}
            style={{
              fontSize: "0.75rem", padding: "4px 10px",
              color: "var(--color-risk-critical)",
              border: "1px solid rgba(239,68,68,0.3)",
            }}
          >
            Deactivate
          </Button>
        </div>
      ),
    },
  ];

  return (
    <RoleGate
      allow={["admin"]}
      fallback={
        <div style={{ padding: 48, textAlign: "center" }}>
          <h1 style={{ fontSize: "1.5rem", color: "var(--color-text)" }}>Access Denied</h1>
          <p style={{ color: "var(--color-text-muted)" }}>You need an administrator account to view this page.</p>
        </div>
      }
    >
      <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", flexWrap: "wrap", gap: 12 }}>
          <Button onClick={() => setShowAdd(true)}>+ Add User</Button>
        </div>

        <DataTable
          columns={columns}
          data={users}
          loading={loading}
          rowKey={u => u.id}
          emptyHeading="No users found"
        />

        {/* Add User Modal */}
        <Modal open={showAdd} onClose={() => { setShowAdd(false); setAddErrors({}); }} title="Add User" maxWidth={480}>
          <form onSubmit={handleAddSubmit} noValidate style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <Input
              label="Full Name"
              value={newUser.name}
              onChange={e => setNewUser(f => ({ ...f, name: e.target.value }))}
              error={addErrors.name}
              required
            />
            <Input
              label="Email (used as username)"
              type="email"
              value={newUser.email}
              onChange={e => setNewUser(f => ({ ...f, email: e.target.value }))}
              error={addErrors.email}
              required
            />
            <Select
              label="Role"
              value={newUser.role}
              onChange={e => setNewUser(f => ({ ...f, role: e.target.value }))}
              options={[
                { value: "analyst", label: "Analyst" },
                { value: "admin", label: "Admin" },
              ]}
            />
            <Input
              label="Password"
              type="password"
              value={newUser.password}
              onChange={e => setNewUser(f => ({ ...f, password: e.target.value }))}
              error={addErrors.password}
              placeholder="Min. 8 chars, upper, lower, number"
              required
            />
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 8 }}>
              <Button variant="secondary" type="button" onClick={() => { setShowAdd(false); setAddErrors({}); }}>
                Cancel
              </Button>
              <Button type="submit" loading={addLoading}>
                Add User
              </Button>
            </div>
          </form>
        </Modal>
      </div>
    </RoleGate>
  );
}
