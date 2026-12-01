
const API_URL = "http://194.5.195.157:7856/api";

// عناصر منو
const menuContainer = document.getElementById("menu-container");
const categoryFilter = document.getElementById("category-filter");
const vegetarianFilter = document.getElementById("vegetarian-filter");
const searchInput = document.getElementById("search-input");
const sortFilter = document.getElementById("sort-filter");

// عناصر صفحه‌بندی
const prevButton = document.getElementById("prev-button");
const nextButton = document.getElementById("next-button");
const pageInfo = document.getElementById("page-info");

// عناصر سبد خرید
const cartContainer = document.getElementById("cart-container");
const cartTotal = document.getElementById("cart-total");

// بازیابی سبد خرید از حافظه مرورگر
let cart = [];

try {
    const savedCart = JSON.parse(localStorage.getItem("cart"));

    if (Array.isArray(savedCart)) {
        cart = savedCart;
    }
} catch (error) {
    console.log("خطا در خواندن سبد خرید:", error);
}

// تنظیمات صفحه‌بندی
let currentPage = 1;
let totalPages = 1;
const pageLimit = 6;


// ذخیره سبد خرید
function saveCart() {
    localStorage.setItem("cart", JSON.stringify(cart));
}


// نمایش سبد خرید و محاسبه جمع کل
function renderCart() {
    cartContainer.innerHTML = "";

    if (cart.length === 0) {
        cartContainer.textContent = "سبد خرید شما خالی است.";
        cartTotal.textContent = "جمع کل: ۰ تومان";
        return;
    }

    let total = 0;

    cart.forEach(function (item) {
        const itemTotal = item.price * item.qty;
        total += itemTotal;

        const cartItem = document.createElement("div");

        const name = document.createElement("p");
        name.textContent = "نام غذا: " + item.name;

        const quantity = document.createElement("p");
        quantity.textContent = "تعداد: " + item.qty;

        const price = document.createElement("p");
        price.textContent =
            "قیمت این ردیف: " + itemTotal + " تومان";

        // دکمه افزایش تعداد
        const increaseButton = document.createElement("button");
        increaseButton.textContent = "+";

        increaseButton.addEventListener("click", function () {
            changeCartQuantity(item.id, 1);
        });

        // دکمه کاهش تعداد
        const decreaseButton = document.createElement("button");
        decreaseButton.textContent = "-";

        decreaseButton.addEventListener("click", function () {
            changeCartQuantity(item.id, -1);
        });

        cartItem.appendChild(name);
        cartItem.appendChild(quantity);
        cartItem.appendChild(price);
        cartItem.appendChild(increaseButton);
        cartItem.appendChild(decreaseButton);

        cartContainer.appendChild(cartItem);
    });

    cartTotal.textContent = "جمع کل: " + total + " تومان";
}


// تغییر تعداد غذا در سبد خرید
function changeCartQuantity(foodId, amount) {
    const item = cart.find(function (item) {
        return item.id === foodId;
    });

    if (!item) {
        return;
    }

    item.qty += amount;

    // اگر تعداد صفر شود، غذا از سبد حذف می‌شود
    if (item.qty <= 0) {
        cart = cart.filter(function (food) {
            return food.id !== foodId;
        });
    }

    saveCart();
    renderCart();
}


// افزودن غذا به سبد خرید
function addToCart(food) {
    const existingItem = cart.find(function (item) {
        return item.id === food.id;
    });

    if (existingItem) {
        existingItem.qty++;
    } else {
        cart.push({
            id: food.id,
            name: food.name,
            price: Number(food.price),
            qty: 1
        });
    }

    saveCart();
    renderCart();
}


// دریافت غذاها از API
function loadMenu() {
    const selectedCategory = categoryFilter.value;
    const onlyVegetarian = vegetarianFilter.checked;
    const searchText = searchInput.value.trim();
    const selectedSort = sortFilter.value;

    const params = new URLSearchParams();

    if (selectedCategory !== "") {
        params.append("category", selectedCategory);
    }

    if (onlyVegetarian) {
        params.append("vegetarian", "true");
    }

    if (searchText !== "") {
        params.append("q", searchText);
    }

    if (selectedSort !== "") {
        params.append("sort", selectedSort);
    }

    params.append("page", currentPage);
    params.append("limit", pageLimit);

    const url = API_URL + "/menu?" + params.toString();

    menuContainer.textContent = "در حال دریافت منو...";

    fetch(url)
        .then(function (response) {
            if (!response.ok) {
                throw new Error("خطا در دریافت منو");
            }

            return response.json();
        })
        .then(function (result) {
            menuContainer.innerHTML = "";

            result.data.forEach(function (food) {
                const foodCard = document.createElement("div");

                foodCard.innerHTML = `
                    <h2>${food.name}</h2>
                    <p>${food.description}</p>
                    <p>قیمت: ${food.price} تومان</p>
                    <p>امتیاز: ${food.rating}</p>
                `;

                // ساخت دکمه افزودن به سبد خرید
                const addButton = document.createElement("button");

                addButton.textContent = "افزودن";

                addButton.addEventListener("click", function () {
                    addToCart(food);
                });

                foodCard.appendChild(addButton);

                menuContainer.appendChild(foodCard);
            });

            if (result.data.length === 0) {
                menuContainer.textContent =
                    "غذایی برای نمایش وجود ندارد.";
            }

            currentPage = result.meta.page;
            totalPages = result.meta.totalPages;

            pageInfo.textContent =
                "صفحه " + currentPage + " از " + totalPages;

            prevButton.disabled = currentPage <= 1;
            nextButton.disabled = currentPage >= totalPages;
        })
        .catch(function (error) {
            menuContainer.textContent =
                "دریافت منو با مشکل مواجه شد.";

            console.log("خطا:", error);
        });
}


// دریافت دسته‌بندی‌ها
fetch(API_URL + "/categories")
    .then(function (response) {
        if (!response.ok) {
            throw new Error("خطا در دریافت دسته‌بندی‌ها");
        }

        return response.json();
    })
    .then(function (categories) {
        categories.forEach(function (category) {
            const option = document.createElement("option");

            option.value = category.id;
            option.textContent = category.name;

            categoryFilter.appendChild(option);
        });
    })
    .catch(function (error) {
        console.log("خطا در دریافت دسته‌بندی‌ها:", error);
    });


// جست‌وجو با تأخیر ۴۰۰ میلی‌ثانیه
let searchTimer;

searchInput.addEventListener("input", function () {
    clearTimeout(searchTimer);

    searchTimer = setTimeout(function () {
        currentPage = 1;
        loadMenu();
    }, 400);
});


// تغییر فیلترها و مرتب‌سازی
function resetAndLoadMenu() {
    currentPage = 1;
    loadMenu();
}

categoryFilter.addEventListener("change", resetAndLoadMenu);
vegetarianFilter.addEventListener("change", resetAndLoadMenu);
sortFilter.addEventListener("change", resetAndLoadMenu);


// صفحه قبلی
prevButton.addEventListener("click", function () {
    if (currentPage > 1) {
        currentPage--;
        loadMenu();
    }
});


// صفحه بعدی
nextButton.addEventListener("click", function () {
    if (currentPage < totalPages) {
        currentPage++;
        loadMenu();
    }
});


// دریافت اولیه منو
loadMenu();


// نمایش سبد خرید ذخیره‌شده هنگام باز شدن صفحه
renderCart();


// دریافت پیشنهادهای ویژه
const specialsContainer = document.getElementById("specials-container");

async function loadSpecials(retryCount = 0) {
    specialsContainer.textContent =
        "در حال دریافت پیشنهادهای ویژه...";

    try {
        const response = await fetch(API_URL + "/specials");

        // تلاش مجدد در صورت دریافت خطای 503
        if (response.status === 503 && retryCount < 3) {
            specialsContainer.textContent =
                "سرویس موقتاً در دسترس نیست؛ تلاش مجدد...";

            await new Promise(function (resolve) {
                setTimeout(resolve, 1000);
            });

            return loadSpecials(retryCount + 1);
        }

        if (!response.ok) {
            throw new Error("دریافت پیشنهادهای ویژه ناموفق بود");
        }

        const result = await response.json();

        const specials = Array.isArray(result)
            ? result
            : result.data;

        if (!Array.isArray(specials)) {
            throw new Error(
                "ساختار اطلاعات پیشنهادهای ویژه نامعتبر است"
            );
        }

        specialsContainer.innerHTML = "";

        specials.forEach(function (food) {
            const card = document.createElement("div");

            const name = document.createElement("h3");
            name.textContent = food.name;

            const description = document.createElement("p");
            description.textContent = food.description || "";

            const price = document.createElement("p");
            price.textContent =
                "قیمت: " + food.price + " تومان";

            card.appendChild(name);
            card.appendChild(description);
            card.appendChild(price);

            specialsContainer.appendChild(card);
        });

        if (specials.length === 0) {
            specialsContainer.textContent =
                "در حال حاضر پیشنهاد ویژه‌ای وجود ندارد.";
        }

    } catch (error) {
        console.log(
            "خطا در دریافت پیشنهادهای ویژه:",
            error
        );

        specialsContainer.innerHTML = "";

        const message = document.createElement("p");
        message.textContent =
            "دریافت پیشنهادهای ویژه با مشکل مواجه شد.";

        const retryButton = document.createElement("button");
        retryButton.textContent = "تلاش دوباره";

        retryButton.addEventListener("click", function () {
            loadSpecials(0);
        });

        specialsContainer.appendChild(message);
        specialsContainer.appendChild(retryButton);
    }
}


// دریافت اولیه پیشنهادهای ویژه
loadSpecials();
