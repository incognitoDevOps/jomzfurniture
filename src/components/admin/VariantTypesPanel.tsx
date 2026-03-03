import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAdminSubcategories } from '@/hooks/useAdmin';
import { 
  useAllVariantTypes, 
  useCreateVariantType, 
  useUpdateVariantType, 
  useDeleteVariantType 
} from '@/hooks/useVariants';

const VariantTypesPanel = () => {
  const { toast } = useToast();
  const { data: subcategories } = useAdminSubcategories();
  const { data: variantTypes, isLoading } = useAllVariantTypes();
  const createVariantType = useCreateVariantType();
  const updateVariantType = useUpdateVariantType();
  const deleteVariantType = useDeleteVariantType();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingType, setEditingType] = useState<{ id: string; name: string; subcategory_id: string } | null>(null);
  const [formData, setFormData] = useState({ name: '', subcategory_id: '' });

  // Get subcategories that don't already have a variant type
  const availableSubcategories = subcategories?.filter(
    sub => !variantTypes?.some(vt => vt.subcategory_id === sub.id) || 
           editingType?.subcategory_id === sub.id
  );

  const handleOpenDialog = (type?: { id: string; name: string; subcategory_id: string }) => {
    if (type) {
      setEditingType(type);
      setFormData({ name: type.name, subcategory_id: type.subcategory_id });
    } else {
      setEditingType(null);
      setFormData({ name: '', subcategory_id: '' });
    }
    setDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name.trim() || !formData.subcategory_id) {
      toast({ title: 'Please fill all fields', variant: 'destructive' });
      return;
    }

    try {
      if (editingType) {
        await updateVariantType.mutateAsync({
          id: editingType.id,
          name: formData.name,
          subcategory_id: formData.subcategory_id,
        });
        toast({ title: 'Variant type updated' });
      } else {
        await createVariantType.mutateAsync({
          name: formData.name,
          subcategory_id: formData.subcategory_id,
        });
        toast({ title: 'Variant type created' });
      }
      setDialogOpen(false);
      setFormData({ name: '', subcategory_id: '' });
    } catch (error: any) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this variant type? Products with variants in this type will lose their variants.')) {
      return;
    }
    try {
      await deleteVariantType.mutateAsync(id);
      toast({ title: 'Variant type deleted' });
    } catch (error: any) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Variant Types</CardTitle>
            <CardDescription>
              Define variant types for subcategories (e.g., "Bed Size" for Beds subcategory)
            </CardDescription>
          </div>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={() => handleOpenDialog()}>
                <Plus className="h-4 w-4 mr-2" />
                Add Variant Type
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>
                  {editingType ? 'Edit Variant Type' : 'Add Variant Type'}
                </DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <Label htmlFor="subcategory">Subcategory</Label>
                  <Select 
                    value={formData.subcategory_id} 
                    onValueChange={(v) => setFormData({ ...formData, subcategory_id: v })}
                  >
                    <SelectTrigger className="mt-1">
                      <SelectValue placeholder="Select subcategory" />
                    </SelectTrigger>
                    <SelectContent>
                      {availableSubcategories?.map((sub) => (
                        <SelectItem key={sub.id} value={sub.id}>
                          {(sub as any).categories?.name} → {sub.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="name">Variant Type Name</Label>
                  <Input
                    id="name"
                    placeholder="e.g., Bed Size, Table Size"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="mt-1"
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    This will be shown as the label when selecting variants
                  </p>
                </div>
                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={createVariantType.isPending || updateVariantType.isPending}>
                    {editingType ? 'Update' : 'Create'}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <p className="text-muted-foreground">Loading...</p>
        ) : variantTypes?.length === 0 ? (
          <p className="text-muted-foreground text-center py-8">
            No variant types defined yet. Add one to enable product variants.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Variant Type</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Subcategory</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {variantTypes?.map((type) => (
                <TableRow key={type.id}>
                  <TableCell className="font-medium">{type.name}</TableCell>
                  <TableCell>{(type as any).subcategories?.categories?.name || '-'}</TableCell>
                  <TableCell>{(type as any).subcategories?.name || '-'}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleOpenDialog({
                          id: type.id,
                          name: type.name,
                          subcategory_id: type.subcategory_id,
                        })}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDelete(type.id)}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
};

export default VariantTypesPanel;
