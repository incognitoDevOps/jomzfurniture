import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Star, User, Edit2, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/contexts/AuthContext';
import { useProductReviews, useUserReview, useCreateReview, useUpdateReview, useDeleteReview } from '@/hooks/useReviews';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { useNavigate } from 'react-router-dom';

interface ProductReviewsProps {
  productId: string;
}

const ProductReviews = ({ productId }: ProductReviewsProps) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  
  const { data: reviews, isLoading } = useProductReviews(productId);
  const { data: userReview } = useUserReview(productId);
  const createReview = useCreateReview();
  const updateReview = useUpdateReview();
  const deleteReview = useDeleteReview();

  const [isWriting, setIsWriting] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [hoverRating, setHoverRating] = useState(0);

  const handleStartReview = () => {
    if (!user) {
      toast({
        title: 'Sign in required',
        description: 'Please sign in to leave a review.',
      });
      navigate('/auth');
      return;
    }
    setIsWriting(true);
    setRating(5);
    setComment('');
  };

  const handleEdit = () => {
    if (userReview) {
      setRating(userReview.rating);
      setComment(userReview.comment || '');
      setIsEditing(true);
    }
  };

  const handleSubmit = async () => {
    try {
      if (isEditing && userReview) {
        await updateReview.mutateAsync({
          reviewId: userReview.id,
          productId,
          rating,
          comment,
        });
        toast({ title: 'Review updated' });
      } else {
        await createReview.mutateAsync({
          productId,
          rating,
          comment,
        });
        toast({ title: 'Review submitted' });
      }
      setIsWriting(false);
      setIsEditing(false);
      setComment('');
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to submit review',
        variant: 'destructive',
      });
    }
  };

  const handleDelete = async () => {
    if (!userReview) return;
    try {
      await deleteReview.mutateAsync({
        reviewId: userReview.id,
        productId,
      });
      toast({ title: 'Review deleted' });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to delete review',
        variant: 'destructive',
      });
    }
  };

  const averageRating = reviews?.length
    ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
    : '0';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-heading font-semibold text-foreground">
            Customer Reviews
          </h3>
          <div className="flex items-center gap-2 mt-1">
            <div className="flex">
              {[...Array(5)].map((_, i) => (
                <Star
                  key={i}
                  className={cn(
                    'h-4 w-4',
                    i < Math.round(Number(averageRating))
                      ? 'fill-gold text-gold'
                      : 'text-muted-foreground'
                  )}
                />
              ))}
            </div>
            <span className="text-sm text-muted-foreground">
              {averageRating} ({reviews?.length || 0} reviews)
            </span>
          </div>
        </div>

        {user && !userReview && !isWriting && (
          <Button onClick={handleStartReview}>Write a Review</Button>
        )}
        {!user && !isWriting && (
          <Button onClick={handleStartReview} variant="outline">
            Sign in to Review
          </Button>
        )}
      </div>

      {/* Write/Edit Review Form */}
      <AnimatePresence>
        {(isWriting || isEditing) && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="border border-border rounded-lg p-4 bg-muted/30"
          >
            <p className="font-medium text-foreground mb-3">
              {isEditing ? 'Edit your review' : 'Your rating'}
            </p>
            <div className="flex gap-1 mb-4">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  onClick={() => setRating(star)}
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(0)}
                  className="p-1"
                >
                  <Star
                    className={cn(
                      'h-6 w-6 transition-colors',
                      star <= (hoverRating || rating)
                        ? 'fill-gold text-gold'
                        : 'text-muted-foreground'
                    )}
                  />
                </button>
              ))}
            </div>
            <Textarea
              placeholder="Share your experience with this product..."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className="mb-4"
              rows={4}
            />
            <div className="flex gap-2">
              <Button
                onClick={handleSubmit}
                disabled={createReview.isPending || updateReview.isPending}
              >
                {createReview.isPending || updateReview.isPending
                  ? 'Submitting...'
                  : isEditing
                  ? 'Update Review'
                  : 'Submit Review'}
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setIsWriting(false);
                  setIsEditing(false);
                }}
              >
                Cancel
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* User's existing review */}
      {userReview && !isEditing && (
        <div className="border border-gold/30 rounded-lg p-4 bg-gold/5">
          <div className="flex items-start justify-between mb-2">
            <div>
              <p className="font-medium text-foreground text-sm">Your Review</p>
              <div className="flex gap-1 mt-1">
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    className={cn(
                      'h-4 w-4',
                      i < userReview.rating ? 'fill-gold text-gold' : 'text-muted-foreground'
                    )}
                  />
                ))}
              </div>
            </div>
            <div className="flex gap-1">
              <Button variant="ghost" size="icon" onClick={handleEdit}>
                <Edit2 className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={handleDelete}
                disabled={deleteReview.isPending}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>
          {userReview.comment && (
            <p className="text-muted-foreground text-sm">{userReview.comment}</p>
          )}
        </div>
      )}

      {/* Reviews List */}
      {isLoading ? (
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="animate-pulse">
              <div className="h-4 bg-muted rounded w-1/4 mb-2" />
              <div className="h-3 bg-muted rounded w-full" />
            </div>
          ))}
        </div>
      ) : reviews && reviews.length > 0 ? (
        <div className="space-y-4">
          {reviews
            .filter((r) => r.user_id !== user?.id)
            .map((review) => (
              <motion.div
                key={review.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="border-b border-border pb-4 last:border-0"
              >
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center">
                    <User className="h-4 w-4 text-muted-foreground" />
                  </div>
                  <div>
                    <p className="font-medium text-foreground text-sm">
                      {review.user_name || 'Anonymous'}
                    </p>
                    <div className="flex items-center gap-2">
                      <div className="flex">
                        {[...Array(5)].map((_, i) => (
                          <Star
                            key={i}
                            className={cn(
                              'h-3 w-3',
                              i < review.rating ? 'fill-gold text-gold' : 'text-muted-foreground'
                            )}
                          />
                        ))}
                      </div>
                      <span className="text-xs text-muted-foreground">
                        {format(new Date(review.created_at), 'MMM d, yyyy')}
                      </span>
                    </div>
                  </div>
                </div>
                {review.comment && (
                  <p className="text-muted-foreground text-sm ml-11">{review.comment}</p>
                )}
              </motion.div>
            ))}
        </div>
      ) : (
        <p className="text-muted-foreground text-sm">No reviews yet. Be the first to review!</p>
      )}
    </div>
  );
};

export default ProductReviews;
