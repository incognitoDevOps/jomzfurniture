import { useState } from 'react';
import { 
  useUsersWithRoles, 
  useSyncUserRoles,
  useToggleUserStatus,
  type AppRole,
  type UserWithRoles 
} from '@/hooks/useUserRoles';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Textarea } from '@/components/ui/textarea';
import { Search, MoreHorizontal, UserCheck, UserX, Shield } from 'lucide-react';
import { format } from 'date-fns';

const ALL_ROLES: { value: AppRole; label: string; description: string }[] = [
  { value: 'admin', label: 'Admin', description: 'Full system control' },
  { value: 'sales_manager', label: 'Sales Manager', description: 'Can add stock, view orders' },
  { value: 'sales_person', label: 'Sales Person', description: 'Can view products, create sales' },
  { value: 'customer', label: 'Customer', description: 'Standard user' },
];

const roleBadgeColors: Record<AppRole, string> = {
  admin: 'bg-purple-100 text-purple-700',
  sales_manager: 'bg-blue-100 text-blue-700',
  sales_person: 'bg-green-100 text-green-700',
  customer: 'bg-gray-100 text-gray-700',
};

const UsersPanel = () => {
  const { data: users = [], isLoading } = useUsersWithRoles();
  const syncUserRoles = useSyncUserRoles();
  const toggleUserStatus = useToggleUserStatus();

  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<AppRole | 'all'>('all');
  const [roleDialogOpen, setRoleDialogOpen] = useState(false);
  const [suspendDialogOpen, setSuspendDialogOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<UserWithRoles | null>(null);
  const [selectedRoles, setSelectedRoles] = useState<AppRole[]>([]);
  const [suspendReason, setSuspendReason] = useState('');

  const filteredUsers = users.filter((user) => {
    const matchesSearch =
      user.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (user.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) ?? false);
    const matchesRole =
      roleFilter === 'all' || user.roles.includes(roleFilter);
    return matchesSearch && matchesRole;
  });

  const handleRoleToggle = (role: AppRole, checked: boolean) => {
    setSelectedRoles((prev) =>
      checked ? [...prev, role] : prev.filter((r) => r !== role)
    );
  };

  const handleSaveRoles = () => {
    if (!selectedUser || selectedRoles.length === 0) return;
    syncUserRoles.mutate({ userId: selectedUser.id, roles: selectedRoles });
    setRoleDialogOpen(false);
    setSelectedUser(null);
  };

  const handleToggleStatus = (activate: boolean) => {
    if (!selectedUser) return;
    toggleUserStatus.mutate({
      userId: selectedUser.id,
      isActive: activate,
      suspendReason: activate ? undefined : suspendReason,
    });
    setSuspendDialogOpen(false);
    setSuspendReason('');
    setSelectedUser(null);
  };

  const openRoleDialog = (user: UserWithRoles) => {
    setSelectedUser(user);
    setSelectedRoles([...user.roles]);
    setRoleDialogOpen(true);
  };

  const openSuspendDialog = (user: UserWithRoles) => {
    setSelectedUser(user);
    setSuspendDialogOpen(true);
  };

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h3 className="text-lg font-heading font-semibold text-foreground">
            User Management
          </h3>
          <p className="text-sm text-muted-foreground">
            Manage user roles and account status
          </p>
        </div>
        <div className="flex gap-2 items-center">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search users..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={roleFilter} onValueChange={(v) => setRoleFilter(v as AppRole | 'all')}>
            <SelectTrigger className="w-[160px] bg-background">
              <SelectValue placeholder="Filter by role" />
            </SelectTrigger>
            <SelectContent className="bg-popover z-50">
              <SelectItem value="all">All Roles</SelectItem>
              {ALL_ROLES.map((role) => (
                <SelectItem key={role.value} value={role.value}>
                  {role.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="bg-card rounded-xl border border-border overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Roles</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Joined</TableHead>
                <TableHead className="w-[50px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8">
                    Loading...
                  </TableCell>
                </TableRow>
              ) : filteredUsers.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                    No users found
                  </TableCell>
                </TableRow>
              ) : (
                filteredUsers.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell>
                      <div>
                        <p className="font-medium text-foreground">
                          {user.full_name || 'No name'}
                        </p>
                        <p className="text-xs text-muted-foreground">{user.email}</p>
                      </div>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {user.phone || '-'}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {user.roles.map((role) => (
                          <Badge key={role} className={roleBadgeColors[role]}>
                            {ALL_ROLES.find((r) => r.value === role)?.label || role}
                          </Badge>
                        ))}
                      </div>
                    </TableCell>
                    <TableCell>
                      {user.is_active ? (
                        <Badge className="bg-green-100 text-green-700">Active</Badge>
                      ) : (
                        <div>
                          <Badge className="bg-red-100 text-red-700">Suspended</Badge>
                          {user.suspended_reason && (
                            <p className="text-xs text-muted-foreground mt-1">
                              {user.suspended_reason}
                            </p>
                          )}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {format(new Date(user.created_at), 'MMM dd, yyyy')}
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => openRoleDialog(user)}>
                            <Shield className="mr-2 h-4 w-4" />
                            Manage Roles
                          </DropdownMenuItem>
                          {user.is_active ? (
                            <DropdownMenuItem
                              className="text-destructive"
                              onClick={() => openSuspendDialog(user)}
                            >
                              <UserX className="mr-2 h-4 w-4" />
                              Suspend Account
                            </DropdownMenuItem>
                          ) : (
                            <DropdownMenuItem
                              onClick={() => {
                                setSelectedUser(user);
                                handleToggleStatus(true);
                              }}
                            >
                              <UserCheck className="mr-2 h-4 w-4" />
                              Activate Account
                            </DropdownMenuItem>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Role Management Dialog */}
      <Dialog open={roleDialogOpen} onOpenChange={setRoleDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Manage User Roles</DialogTitle>
            <DialogDescription>
              Select roles for {selectedUser?.full_name || selectedUser?.email}. 
              A user must have at least one role.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4 space-y-4">
            {ALL_ROLES.map((role) => (
              <div
                key={role.value}
                className="flex items-start space-x-3 p-3 rounded-lg border border-border hover:bg-accent/50 transition-colors"
              >
                <Checkbox
                  id={`role-${role.value}`}
                  checked={selectedRoles.includes(role.value)}
                  onCheckedChange={(checked) =>
                    handleRoleToggle(role.value, checked === true)
                  }
                  disabled={
                    // Prevent unchecking the last role
                    selectedRoles.length === 1 && selectedRoles.includes(role.value)
                  }
                />
                <div className="flex-1">
                  <Label
                    htmlFor={`role-${role.value}`}
                    className="text-sm font-medium cursor-pointer"
                  >
                    {role.label}
                  </Label>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {role.description}
                  </p>
                </div>
                <Badge className={`${roleBadgeColors[role.value]} text-xs`}>
                  {role.label}
                </Badge>
              </div>
            ))}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRoleDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleSaveRoles}
              disabled={syncUserRoles.isPending || selectedRoles.length === 0}
            >
              {syncUserRoles.isPending ? 'Saving...' : 'Save Roles'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Suspend Dialog */}
      <Dialog open={suspendDialogOpen} onOpenChange={setSuspendDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Suspend User Account</DialogTitle>
            <DialogDescription>
              Suspend the account for {selectedUser?.full_name || selectedUser?.email}. 
              The user will not be able to access staff features.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <Textarea
              placeholder="Reason for suspension (optional)"
              value={suspendReason}
              onChange={(e) => setSuspendReason(e.target.value)}
              rows={3}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSuspendDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => handleToggleStatus(false)}
              disabled={toggleUserStatus.isPending}
            >
              {toggleUserStatus.isPending ? 'Suspending...' : 'Suspend Account'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default UsersPanel;
