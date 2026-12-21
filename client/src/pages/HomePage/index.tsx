import React, { useMemo } from 'react';
import { useProducts } from '@client/src/hooks/use-store';
import type { Product } from '@shared/api.interface';
import HomeHero from './components/HomeHero';
import SelectedWorks from './components/SelectedWorks';
import HeritageFeature from './components/HeritageFeature';
import ProcessPreview from './components/ProcessPreview';
import WallPreviewTeaser from './components/WallPreviewTeaser';
import StudioTeaser from './components/StudioTeaser';
import CollectorPromises from './components/CollectorPromises';

const SELECTED_WORKS_COUNT = 4;

const HomePage: React.FC = () => {
  const productsQuery = useProducts({ limit: 8 });

  const products: Product[] = useMemo(
    () => productsQuery.data?.items ?? [],
    [productsQuery.data],
  );

  const selectedWorks: Product[] = useMemo(() => {
    const featured: Product[] = products.filter((item: Product) => item.featured);
    const others: Product[] = products.filter((item: Product) => !item.featured);
    return [...featured, ...others].slice(0, SELECTED_WORKS_COUNT);
  }, [products]);

  const previewArtwork: Product | null = selectedWorks.length > 0 ? selectedWorks[0] : null;

  return (
    <>
      <HomeHero />
      <SelectedWorks query={productsQuery} works={selectedWorks} />
      <HeritageFeature />
      <ProcessPreview />
      <WallPreviewTeaser artwork={previewArtwork} />
      <StudioTeaser />
      <CollectorPromises />
    </>
  );
};

export default HomePage;
