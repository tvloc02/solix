import React, { useState, useEffect } from 'react';
import { userApi } from '../../api/user.api';
import Loading from '../../components/common/Loading';
import Button from '../../components/common/Button';
import { Check, Save } from 'lucide-react';

const PermissionManagement = () => {
  const [permissions, setPermissions] = useState([]);
  const [roles, setRoles] = useState([]);
  const [selectedRole, setSelectedRole] = useState(null);
  const [rolePerms, setRolePerms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    Promise.all([userApi.getPermissions(), userApi.getRoles()])
      .then(([permRes, roleRes]) => {
        setPermissions(permRes.data || []);
        const loadedRoles = roleRes.data || [];
        setRoles(loadedRoles);
        if (loadedRoles.length > 0) {
          const first = loadedRoles.find(r => r.name === 'manager') || loadedRoles[0];
          setSelectedRole(first);
          setRolePerms(first.permissions || []);
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const handleSelectRole = (r) => {
    setSelectedRole(r);
    setRolePerms(r.permissions || []);
    setSavedNotice(false);
  };

  const togglePerm = (code) => {
    if (rolePerms.includes(code)) {
      setRolePerms(rolePerms.filter(p => p !== code));
    } else {
      setRolePerms([...rolePerms, code]);
    }
  };

  const handleSave = async () => {
    if (!selectedRole) return;
    setSaving(true);
    try {
      await userApi.updateRole(selectedRole._id, rolePerms);
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2500);
    } catch (err) {
      alert(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loading text="Đang tải danh sách quyền..." />;

  // Group permissions
  const groups = {};
  permissions.forEach(p => {
    if (!groups[p.group]) groups[p.group] = [];
    groups[p.group].push(p);
  });

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-extrabold text-white">Phân Quyền Chi Tiết Theo Chức Vụ</h1>
          <p className="text-xs text-slate-400 mt-1">Cấp quyền truy cập cho từng chức danh trong hệ thống</p>
        </div>
        <Button onClick={handleSave} loading={saving} icon={Save} size="sm">
          Lưu phân quyền
        </Button>
      </div>

      {savedNotice && (
        <div className="p-3 mb-6 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-xs font-bold">
          ✓ Đã lưu cập nhật phân quyền thành công!
        </div>
      )}

      {/* Role Selector Tabs */}
      <div className="flex gap-3 mb-8">
        {roles.map(r => (
          <button
            key={r._id}
            onClick={() => handleSelectRole(r)}
            className={`px-4 py-2.5 rounded-xl font-bold text-xs transition-all ${
              selectedRole?._id === r._id
                ? 'bg-pink-600 text-white shadow-lg shadow-pink-600/30'
                : 'bg-white/5 text-slate-400 hover:bg-white/10'
            }`}
          >
            {r.displayName}
          </button>
        ))}
      </div>

      {/* Permissions Matrix */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {Object.entries(groups).map(([groupName, perms]) => (
          <div key={groupName} className="mgmt-card">
            <h4 className="text-xs font-bold uppercase tracking-wider text-pink-400 mb-4 pb-2 border-b border-white/5">
              Phân hệ: {groupName}
            </h4>
            <div className="space-y-3">
              {perms.map(p => {
                const checked = rolePerms.includes(p.code);
                return (
                  <label
                    key={p.code}
                    className="flex items-start gap-3 cursor-pointer text-xs group"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => togglePerm(p.code)}
                      className="mt-0.5 rounded border-slate-700 bg-slate-900 text-pink-600 focus:ring-pink-500 cursor-pointer"
                    />
                    <div>
                      <span className="font-semibold text-slate-200 group-hover:text-white block">
                        {p.name}
                      </span>
                      <span className="text-[11px] text-slate-500 font-mono">{p.code}</span>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default PermissionManagement;
