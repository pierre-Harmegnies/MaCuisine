import { Routes, Route } from "react-router-dom";
import Layout from "./components/Layout";
import HomePage from "./pages/HomePage";
import RecipesPage from "./pages/RecipesPage";
import IndexPage from "./pages/IndexPage";
import RecipePage from "./pages/RecipePage";
import NewRecipePage from "./pages/NewRecipePage";
import EditRecipePage from "./pages/EditRecipePage";
import ShoppingPage from "./pages/ShoppingPage";
import MenuPage from "./pages/MenuPage";
import SuggestPage from "./pages/SuggestPage";
import ArticlesPage from "./pages/ArticlesPage";
import ArticlePage from "./pages/ArticlePage";
import ArticleEditPage from "./pages/ArticleEditPage";
import StockPage from "./pages/StockPage";

export default function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/recettes" element={<RecipesPage />} />
        <Route path="/index" element={<IndexPage />} />
        <Route path="/recette/:slug" element={<RecipePage />} />
        <Route path="/nouvelle" element={<NewRecipePage />} />
        <Route path="/modifier/:slug" element={<EditRecipePage />} />
        <Route path="/courses" element={<ShoppingPage />} />
        <Route path="/menu" element={<MenuPage />} />
        <Route path="/suggestions" element={<SuggestPage />} />
        <Route path="/pratique" element={<ArticlesPage />} />
        <Route path="/pratique/nouveau" element={<ArticleEditPage />} />
        <Route path="/pratique/:slug/modifier" element={<ArticleEditPage />} />
        <Route path="/stock" element={<StockPage />} />
        <Route path="/pratique/:slug" element={<ArticlePage />} />
      </Routes>
    </Layout>
  );
}
