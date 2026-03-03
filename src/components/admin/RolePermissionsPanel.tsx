import { useState, useEffect } from 'react';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Shield, Save } from 'lucide-react';
import {
  ADMIN_SECTIONS,
  useAllRolePermissions,
  useBulkUpdateRolePermissions,
  type RolePermission,
} from '@/hooks/useRolePermissions';
import type { AppRole } from '@/hooks/useUserRoles';

const ALL_ROLES: { value: AppRole; label: string }[] = [
  { value: 'admin', label: 'Admin' },
  { value: 'sales_manager', label: 'Sales Manager' },
  { value: 'sales_person', label: 'Sales Person' },
  { value: 'customer', label: 'Customer' },
];

const ACTIONS = ['can_read', 'can_create', 'can_edit', 'can_delete'] as const;
const ACTION_LABELS: Record<string, string> = {
  can_read: 'Read',
  can_create: 'Create',
  can_edit: 'Edit',
  can_delete: 'Delete',
};

const RolePermissionsPanel = () => {
  const { data: allPermissions = [], isLoading } = useAllRolePermissions();
  const bulkUpdate = useBulkUpdateRolePermissions();
  const [selectedRole, setSelectedRole] = useState<AppRole>('admin');
  const [localPerms, setLocalPerms] = useState<Record<string, Record<string, boolean>>>({});
  const [hasChanges, setHasChanges] = useState(false);

  // Initialize local state when data loads or role changes
  useEffect(() => {
    const permsForRole = allPermissions.filter((p) => p.role === selectedRole);
    const map: Record<string, Record<string, boolean>> = {};
    for (const section of ADMIN_SECTIONS) {
      const existing = permsForRole.find((p) => p.section === section.id);
      map[section.id] = {
        can_read: existing?.can_read ?? false,
        can_create: existing?.can_create ?? false,
        can_edit: existing?.can_edit ?? false,
        can_delete: existing?.can_delete ?? false,
      };
    }
    setLocalPerms(map);
    setHasChanges(false);
  }, [allPermissions, selectedRole]);

  const togglePerm = (section: string, action: string, checked: boolean) => {
    setLocalPerms((prev) => ({
      ...prev,
      [section]: { ...prev[section], [action]: checked },
    }));
    setHasChanges(true);
  };

  const toggleAllForSection = (section: string, checked: boolean) => {
    setLocalPerms((prev) => ({
      ...prev,
      [section]: {
        can_read: checked,
        can_create: checked,
        can_edit: checked,
        can_delete: checked,
      },
    }));
    setHasChanges(true);
  };

  const toggleAllForAction = (action: string, checked: boolean) => {
    setLocalPerms((prev) => {
      const next = { ...prev };
      for (const section of ADMIN_SECTIONS) {
        next[section.id] = { ...next[section.id], [action]: checked };
      }
      return next;
    });
    setHasChanges(true);
  };

  const handleSave = () => {
    const updates = ADMIN_SECTIONS.map((section) => ({
      role: selectedRole,
      section: section.id,
      can_read: localPerms[section.id]?.can_read ?? false,
      can_create: localPerms[section.id]?.can_create ?? false,
      can_edit: localPerms[section.id]?.can_edit ?? false,
      can_delete: localPerms[section.id]?.can_delete ?? false,
    }));
    bulkUpdate.mutate(updates);
    setHasChanges(false);
  };

  const isAllCheckedForAction = (action: string) =>
    ADMIN_SECTIONS.every((s) => localPerms[s.id]?.[action]);

  const isAllCheckedForSection = (section: string) =>
    ACTIONS.every((a) => localPerms[section]?.[a]);

  if (isLoading) {
    return <div className="py-8 text-center text-muted-foreground">Loading permissions...</div>;
  }

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h3 className="text-lg font-heading font-semibold text-foreground flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Role Permissions
          </h3>
          <p className="text-sm text-muted-foreground">
            Configure granular Read, Create, Edit, Delete access per section for each role
          </p>
        </div>
        <div className="flex gap-2 items-center">
          <Select value={selectedRole} onValueChange={(v) => setSelectedRole(v as AppRole)}>
            <SelectTrigger className="w-[180px] bg-background">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-popover z-50">
              {ALL_ROLES.map((role) => (
                <SelectItem key={role.value} value={role.value}>
                  {role.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button onClick={handleSave} disabled={!hasChanges || bulkUpdate.isPending} size="sm">
            <Save className="mr-1 h-4 w-4" />
            {bulkUpdate.isPending ? 'Saving...' : 'Save'}
          </Button>
        </div>
      </div>

      <div className="bg-card rounded-xl border border-border overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="min-w-[160px]">Section</TableHead>
                {ACTIONS.map((action) => (
                  <TableHead key={action} className="text-center w-[100px]">
                    <div className="flex flex-col items-center gap-1">
                      <span>{ACTION_LABELS[action]}</span>
                      <Checkbox
                        checked={isAllCheckedForAction(action)}
                        onCheckedChange={(checked) => toggleAllForAction(action, checked === true)}
                        aria-label={`Toggle all ${ACTION_LABELS[action]}`}
                      />
                    </div>
                  </TableHead>
                ))}
                <TableHead className="text-center w-[80px]">All</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {ADMIN_SECTIONS.map((section) => (
                <TableRow key={section.id}>
                  <TableCell>
                    <span className="font-medium text-foreground">{section.label}</span>
                  </TableCell>
                  {ACTIONS.map((action) => (
                    <TableCell key={action} className="text-center">
                      <div className="flex justify-center">
                        <Checkbox
                          checked={localPerms[section.id]?.[action] ?? false}
                          onCheckedChange={(checked) =>
                            togglePerm(section.id, action, checked === true)
                          }
                        />
                      </div>
                    </TableCell>
                  ))}
                  <TableCell className="text-center">
                    <div className="flex justify-center">
                      <Checkbox
                        checked={isAllCheckedForSection(section.id)}
                        onCheckedChange={(checked) =>
                          toggleAllForSection(section.id, checked === true)
                        }
                      />
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>

      {hasChanges && (
        <p className="text-sm text-amber-600 mt-2">
          You have unsaved changes. Click Save to apply.
        </p>
      )}
    </div>
  );
};

export default RolePermissionsPanel;
