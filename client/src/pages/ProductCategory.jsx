import React, { useEffect } from "react";
import { useAppContext } from "../context/AppContext";
import { useParams } from "react-router-dom";
import { categories } from "../assets/assets";
import ProductCard from "../components/ProductCard";
import { EmptyState, ProductGridSkeleton } from "../components/LoadingStates";

const ProductCategory = () => {
	const { products, loading, fetchProducts, setSearchQuery } = useAppContext();
	const { category } = useParams();

	useEffect(() => {
		fetchProducts();
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [category]);

	const searchCategory = categories.find((item) => {
		return item.path === category;
	});

	const filteredProducts = products.filter((product) => {
		return product.category === searchCategory?.text;
	});

	return (
		<div className="mt-16">
			{searchCategory && (
				<div className="flex flex-col items-end w-max">
					<p className="text-2xl font-medium text-primary-forest-green/80">
						{searchCategory.text}
					</p>
					<div className="w-16 h-0.5 bg-primary-forest-green rounded-full"></div>
				</div>
			)}
			{loading ? (
				<ProductGridSkeleton />
			) : filteredProducts.length > 0 ? (
				<div className="grid grid-cols-1 min-[420px]:grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 md:gap-6 mt-6">
					{filteredProducts.map((product, index) => (
						<ProductCard key={product._id || product.id || index} product={product} />
					))}
				</div>
			) : (
				<div className="mt-6">
					<EmptyState
						title="Nothing in this category yet"
						description="We're restocking this aisle. Browse the full catalog in the meantime."
						actionLabel="Browse all products"
						actionTo="/products"
						onAction={() => setSearchQuery("")}
					/>
				</div>
			)}
		</div>
	);
};

export default ProductCategory;
