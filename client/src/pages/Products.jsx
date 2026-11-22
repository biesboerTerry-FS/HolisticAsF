import React, { useEffect, useState } from "react";
import { useAppContext } from "../context/AppContext";
import ProductCard from "../components/ProductCard";
import { EmptyState, ProductGridSkeleton } from "../components/LoadingStates";
// import Categories from "../components/Categories";

const Products = () => {
	const { products, loading, fetchProducts, searchQuery, setSearchQuery } =
		useAppContext();
	const [filteredProducts, setFilteredProducts] = useState([]);

	useEffect(() => {
		fetchProducts();
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	useEffect(() => {
		if (searchQuery.length > 0) {
			setFilteredProducts(
				products.filter((item) =>
					item.name.toLowerCase().includes(searchQuery.toLowerCase()),
				),
			);
		} else {
			setFilteredProducts(products);
		}
	}, [searchQuery, products]);

	return (
		<div className="mt-16 flex flex-col flex-auto">
			<div className="flex flex-col flex-auto items-end w-max">
				<p className="text-secondary-golden-honey text-2xl font-medium">
					all{" "}
					<span className="text-primary-forest-green">products</span>
				</p>
				<div className="w-16 h-0.5 bg-primary-sage-green rounded-full"></div>
			</div>

			{loading ? (
				<ProductGridSkeleton />
			) : filteredProducts.length > 0 ? (
				<div
					className="grid grid-cols-1 sm:grid-cols-2 md:justify-around sm:justify-center
					 md:grid-cols-3 gap-1.5 md:gap-3 lg:grid-cols-4 mt-6"
				>
					{filteredProducts.map((item, index) => (
						<ProductCard key={item._id || item.id || item.upc || index} product={item} />
					))}
				</div>
			) : (
				<div className="mt-6">
					<EmptyState
						title="No products found"
						description={
							searchQuery
								? `We couldn't find anything for “${searchQuery}”. Try a different search or browse the full catalog.`
								: "Our catalog is being restocked. Check back soon for fresh finds."
						}
						actionLabel="Clear search"
						onAction={() => setSearchQuery("")}
					/>
				</div>
			)}
			{/* <Categories /> */}
		</div>
	);
};

export default Products;
