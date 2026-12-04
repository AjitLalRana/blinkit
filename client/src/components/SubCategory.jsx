import { useDispatch, useSelector } from "react-redux";
import { useLocation, useNavigate } from "react-router-dom";
import { DECOR_THEMES } from "../config/decorThemes";
import {
  selectActiveSubCategory,
  setActiveSubCategory,
} from "../store/reducres/productSlice";

const SubCategory = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const activeCategory = useSelector(selectActiveSubCategory);

  const handleSelect = (cat) => {
    dispatch(setActiveSubCategory(cat));
    if (location.pathname === "/") {
      const el = document.getElementById("home-products");
      el?.scrollIntoView({ behavior: "smooth", block: "start" });
    } else if (location.pathname !== "/products") {
      navigate("/products");
    }
  };

  return (
    <div className="border-t border-[rgb(var(--border))] bg-[rgb(var(--surface))] flex relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-8 h-10 flex items-center gap-6 sm:gap-8 text-[11px] uppercase tracking-[0.15em] font-semibold text-[rgb(var(--text-secondary))] overflow-x-auto whitespace-nowrap no-scrollbar">
        {DECOR_THEMES.map((theme) => {
          const cat = theme.tab;
          const isActive = cat === activeCategory;
          return (
            <button
              key={theme.id}
              type="button"
              onClick={() => handleSelect(cat)}
              className="relative flex items-center gap-1.5 pb-2 pt-1 cursor-pointer group shrink-0"
            >
              <span
                className="h-0 w-0 rounded-full transition-transform duration-200 group-hover:scale-125"
                style={{ backgroundColor: theme.dot }}
              />
              <span
                className={`transition-colors ${isActive
                    ? "text-[rgb(var(--primary))]"
                    : "hover:text-[rgb(var(--primary))]"
                  } ${cat === "Sale" ? "text-[rgb(var(--danger))]" : ""}`}
              >
                {cat}
              </span>

              {/* animated underline */}
              <div
                className={`absolute left-0 bottom-0 h-[2px] transition-all duration-300 ${isActive ? "w-full" : "w-0"
                  }`}
                style={{
                  backgroundColor:
                    cat === "Sale" ? "rgb(var(--danger))" : "rgb(var(--primary))",
                }}
              />
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default SubCategory;