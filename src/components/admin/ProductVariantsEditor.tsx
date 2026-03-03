import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Plus, Trash2, GripVertical } from 'lucide-react';
import { useVariantType, useProductVariants, useSaveProductVariants } from '@/hooks/useVariants';
import { useToast } from '@/hooks/use-toast';

interface Variant {
  id?: string;
  name: string;
  price: number;
  stock_quantity: number;
  is_default: boolean;
}

interface ProductVariantsEditorProps {
  productId: string | null;
  subcategoryId: string | null;
  onVariantsChange?: (hasVariants: boolean) => void;
}

const ProductVariantsEditor = ({ productId, subcategoryId, onVariantsChange }: ProductVariantsEditorProps) => {
  const { toast } = useToast();
  const { data: variantType } = useVariantType(subcategoryId);
  const { data: existingVariants } = useProductVariants(productId);
  const saveVariants = useSaveProductVariants();

  const [variants, setVariants] = useState<Variant[]>([]);
  const [isDirty, setIsDirty] = useState(false);

  // Load existing variants when product changes
  useEffect(() => {
    if (existingVariants && existingVariants.length > 0) {
      setVariants(existingVariants.map(v => ({
        id: v.id,
        name: v.name,
        price: Number(v.price),
        stock_quantity: v.stock_quantity,
        is_default: v.is_default || false,
      })));
    } else {
      setVariants([]);
    }
    setIsDirty(false);
  }, [existingVariants]);

  // Notify parent of variant status
  useEffect(() => {
    onVariantsChange?.(variants.length > 0);
  }, [variants.length, onVariantsChange]);

  const addVariant = () => {
    setVariants([...variants, { name: '', price: 0, stock_quantity: 0, is_default: variants.length === 0 }]);
    setIsDirty(true);
  };

  const removeVariant = (index: number) => {
    const newVariants = variants.filter((_, i) => i !== index);
    // If we removed the default, make the first one default
    if (variants[index].is_default && newVariants.length > 0) {
      newVariants[0].is_default = true;
    }
    setVariants(newVariants);
    setIsDirty(true);
  };

  const updateVariant = (index: number, field: keyof Variant, value: any) => {
    const newVariants = [...variants];
    newVariants[index] = { ...newVariants[index], [field]: value };
    
    // If setting this as default, unset others
    if (field === 'is_default' && value === true) {
      newVariants.forEach((v, i) => {
        if (i !== index) v.is_default = false;
      });
    }
    
    setVariants(newVariants);
    setIsDirty(true);
  };

  const handleSave = async () => {
    if (!productId) {
      toast({ title: 'Save the product first before adding variants', variant: 'destructive' });
      return;
    }

    // Validate variants
    for (const v of variants) {
      if (!v.name.trim()) {
        toast({ title: 'All variants must have a name', variant: 'destructive' });
        return;
      }
      if (v.price <= 0) {
        toast({ title: 'All variants must have a valid price', variant: 'destructive' });
        return;
      }
    }

    try {
      await saveVariants.mutateAsync({ productId, variants });
      toast({ title: 'Variants saved successfully' });
      setIsDirty(false);
    } catch (error: any) {
      toast({ title: 'Error saving variants', description: error.message, variant: 'destructive' });
    }
  };

  // If no variant type for this subcategory, don't show the editor
  if (!variantType) {
    return null;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <Label className="text-base font-semibold">{variantType.name}</Label>
          <p className="text-sm text-muted-foreground">
            Add different {variantType.name.toLowerCase()} options with their own prices
          </p>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={addVariant}>
          <Plus className="h-4 w-4 mr-1" />
          Add Variant
        </Button>
      </div>

      {variants.length === 0 ? (
        <p className="text-sm text-muted-foreground py-4 text-center border border-dashed rounded-lg">
          No variants added. Click "Add Variant" to create size/type options.
        </p>
      ) : (
        <div className="space-y-3">
          {variants.map((variant, index) => (
            <div key={index} className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
              <GripVertical className="h-4 w-4 text-muted-foreground cursor-move" />
              
              <div className="flex-1 grid grid-cols-4 gap-3">
                <div>
                  <Label className="text-xs">Name</Label>
                  <Input
                    placeholder="e.g., 5x6"
                    value={variant.name}
                    onChange={(e) => updateVariant(index, 'name', e.target.value)}
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label className="text-xs">Price (KSh)</Label>
                  <Input
                    type="number"
                    value={variant.price}
                    onChange={(e) => updateVariant(index, 'price', parseFloat(e.target.value) || 0)}
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label className="text-xs">Stock</Label>
                  <Input
                    type="number"
                    value={variant.stock_quantity}
                    onChange={(e) => updateVariant(index, 'stock_quantity', parseInt(e.target.value) || 0)}
                    className="mt-1"
                  />
                </div>
                <div className="flex items-center gap-2 pt-5">
                  <Switch
                    checked={variant.is_default}
                    onCheckedChange={(checked) => updateVariant(index, 'is_default', checked)}
                  />
                  <Label className="text-xs">Default</Label>
                </div>
              </div>

              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => removeVariant(index)}
              >
                <Trash2 className="h-4 w-4 text-destructive" />
              </Button>
            </div>
          ))}
        </div>
      )}

      {productId && isDirty && variants.length > 0 && (
        <Button 
          type="button" 
          onClick={handleSave} 
          disabled={saveVariants.isPending}
          className="w-full"
        >
          Save Variants
        </Button>
      )}
      
      {!productId && variants.length > 0 && (
        <p className="text-sm text-amber-600">
          Save the product first, then you can save the variants.
        </p>
      )}
    </div>
  );
};

export default ProductVariantsEditor;
