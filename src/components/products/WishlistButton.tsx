import { Heart } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { useIsInWishlist, useToggleWishlist } from '@/hooks/useWishlist';
import { useToast } from '@/hooks/use-toast';
import { useNavigate } from 'react-router-dom';
import { cn } from '@/lib/utils';

interface WishlistButtonProps {
  productId: string;
  variant?: 'icon' | 'full';
  className?: string;
}

const WishlistButton = ({ productId, variant = 'icon', className }: WishlistButtonProps) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  
  const { data: isInWishlist, isLoading: isChecking } = useIsInWishlist(productId);
  const { toggle, isLoading } = useToggleWishlist();

  const handleClick = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!user) {
      toast({
        title: 'Sign in required',
        description: 'Please sign in to add items to your wishlist.',
      });
      navigate('/auth');
      return;
    }

    try {
      await toggle(productId, isInWishlist || false);
      toast({
        title: isInWishlist ? 'Removed from wishlist' : 'Added to wishlist',
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to update wishlist',
        variant: 'destructive',
      });
    }
  };

  if (variant === 'icon') {
    return (
      <Button
        variant="outline"
        size="lg"
        onClick={handleClick}
        disabled={isLoading || isChecking}
        className={className}
      >
        <Heart
          className={cn(
            'h-5 w-5 transition-colors',
            isInWishlist && 'fill-red-500 text-red-500'
          )}
        />
      </Button>
    );
  }

  return (
    <Button
      variant="outline"
      onClick={handleClick}
      disabled={isLoading || isChecking}
      className={cn('gap-2', className)}
    >
      <Heart
        className={cn(
          'h-4 w-4 transition-colors',
          isInWishlist && 'fill-red-500 text-red-500'
        )}
      />
      {isInWishlist ? 'Remove from Wishlist' : 'Add to Wishlist'}
    </Button>
  );
};

export default WishlistButton;
