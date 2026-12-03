import { isApiError } from '@/api/ApiError';
import { BookSection } from '@/features/catalogue/BookSection';
import { useBookSections, useRecommendations } from '@/features/catalogue/hooks';
import { useAuth } from '@/features/auth/useAuth';

/** The three landing sections (slide 04). "Recommended for You" is personalised once signed in. */
export function LandingSections() {
  const { status } = useAuth();
  const signedIn = status === 'authenticated';
  const sections = useBookSections();
  const recommendations = useRecommendations(signedIn);

  const errorMessage = sections.isError
    ? isApiError(sections.error)
      ? sections.error.message
      : 'We could not load the books. Please try again.'
    : undefined;
  const retry = () => void sections.refetch();

  const recommended = signedIn && recommendations.data ? recommendations.data : sections.data?.recommended;

  return (
    <>
      <BookSection
        title="Recommended for You"
        books={recommended}
        loading={sections.isPending}
        errorMessage={errorMessage}
        onRetry={retry}
      />
      {/* One error message for the whole page is enough; the other sections stay quiet. */}
      <BookSection title="Bestsellers this Month" books={sections.data?.bestsellers} loading={sections.isPending} />
      <BookSection title="New Launches" books={sections.data?.newLaunches} loading={sections.isPending} />
    </>
  );
}
