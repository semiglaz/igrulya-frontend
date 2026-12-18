import SiteHeader from "@/components/SiteHeader";
import ProductCatalog from "@/components/ProductCatalog";
import StoreFooter from "@/components/StoreFooter";
export default function CatalogPage(){return <main><SiteHeader/><section className="catalog-page-wrap"><span className="eyebrow" data-reveal="up">КАТАЛОГ ИГРУШЕК</span><h1 data-reveal="up">Выберите игрушку для новых открытий</h1><ProductCatalog/></section></main>}
