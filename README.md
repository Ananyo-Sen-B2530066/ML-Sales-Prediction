# ML Sales Prediction: Video Game Sales Analysis and Sales Atlas

This project started as a machine learning study of global video game sales. The [original analysis and reports](#original-analysis-and-reports) cover exploratory data analysis, feature engineering, and a comparison of six regression models. **Sales Atlas** is the interactive application built on the same dataset, with a separate model for predictions using information available before release.

## Sales Atlas dashboard

Sales Atlas explores 16,598 game-platform releases from the [Video Game Sales dataset](https://www.kaggle.com/datasets/gregorut/videogamesales) and estimates lifetime global sales for a game profile. FastAPI serves the prediction model and a React dashboard with interactive Plotly charts.

- **Sales Overview:** Filter by platform, genre, publisher, and release year. Compare regional sales in a donut chart, rank platforms or genres, and sort the release table. The trend chart groups lifetime sales by **release year**; it does not show copies purchased in each calendar year.
- **Predict Sales:** Enter a year, platform, genre, and publisher to estimate copies sold. Compare the result with a histogram of earlier releases on the same platform and in the same genre. The dashboard shows the model’s average error alongside a median-sales baseline.

## Dataset and project structure

Each row in `vgsales.csv` describes a game on one platform. `Rank`, `Name`, `Platform`, `Year`, `Genre`, and `Publisher` identify and describe the release. `NA_Sales`, `EU_Sales`, `JP_Sales`, and `Other_Sales` record regional sales; `Global_Sales` is the prediction target. All five sales columns are in millions of copies.

```text
ML-Sales-Prediction/
├── vgsales.csv                    # Shared dataset
├── game_data_eda.py               # Exploratory analysis
├── game_regression_original.py    # Regression on raw global sales
├── game_regression_all.py         # Regression on log-transformed sales
├── Report/                        # Full and short research reports
├── dashboard/                     # FastAPI backend and offline model training
│   ├── api.py
│   ├── data.py
│   └── train.py
├── frontend/                      # React, Plotly, and Vite
├── requirements.txt               # Dashboard and prediction model
├── requirements-research.txt      # Dashboard dependencies plus research libraries
├── .gitignore
└── README.md
```

## Run locally

Clone the project if you do not already have a local copy:

```bash
git clone https://github.com/Ananyo-Sen-B2530066/ML-Sales-Prediction.git
cd ML-Sales-Prediction
```

Use Python 3.11+ and Node.js 22.12+. From the repository root (the folder containing `vgsales.csv`), run:

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python -m dashboard.train
npm ci --prefix frontend
npm run build --prefix frontend
python -m uvicorn dashboard.api:app --port 8000
```

Open [the dashboard](http://localhost:8000) or [the interactive API docs](http://localhost:8000/docs). On subsequent runs, activate the environment and run the Uvicorn command. Retrain after changing the dataset or model; rebuild after changing the frontend.

## Deploy to Vercel

1. Add a `pyproject.toml` at the repository root with the following [FastAPI configuration](https://vercel.com/docs/frameworks/backend/fastapi):

   ```toml
   [tool.vercel]
   entrypoint = "dashboard.api:app"

   [tool.vercel.scripts]
   build = "npm ci --prefix frontend && npm run build --prefix frontend && python -m dashboard.train"
   ```

2. Push the configuration, `requirements.txt`, `vgsales.csv`, `dashboard/*.py`, and the frontend sources (including `frontend/package-lock.json`) to GitHub. The build generates `frontend/dist/` and `dashboard/sales_model.joblib`; neither needs to be committed.
3. [Import the repository into Vercel](https://vercel.com/new). Use the repository root as the **Root Directory**, select **FastAPI**, and leave the build command override unset so Vercel uses the command above.
4. Open the deployment URL. Check that **Sales Overview** loads and submit a profile in **Predict Sales** to verify that the deployed API can load the trained model.

## Model and units

`dashboard/train.py` trains a random forest on log-transformed global sales using only release year, platform, genre, and publisher. It evaluates on later release years against the median sales of the earlier training releases, then refits on all dated releases. Regional sales are available for exploration but are not prediction inputs.

The CSV and the `sales` value returned by `POST /api/predict` use **millions of copies**: `0.5` means 500,000 copies. The dashboard converts this to a copy count. `GET /api/releases` provides the historical data used by the charts.

## Original analysis and reports

**Exploratory analysis.** `game_data_eda.py` checks missing values and duplicates, summarizes the numerical columns, and plots raw and log-transformed global sales. Its outputs include a correlation heatmap, sales box plots by genre, platform, and publisher, outlier plots, and sales trends by release year.

**Feature engineering.** Both regression scripts fill missing release years and publishers, group rare publishers, scale the year, and create features for release age, regional sales proportions, and interactions between genre, platform, and publisher. They fit a target encoder on the training split to represent categorical features numerically.

**Models and evaluation.** Both pipelines compare Linear Regression, Ridge Regression, Lasso Regression, Random Forest, Gradient Boosting, and XGBoost on a random 70% training, 20% validation, and 10% test split. The original pipeline predicts raw global sales; the enhanced pipeline trains on `log1p(Global_Sales)` and reports results on both the log scale and the original sales scale. The scripts print mean absolute error (MAE), root mean squared error (RMSE), and R², and display comparative R² charts, residual distributions, predicted-versus-actual plots, and feature importance plots.

**Research stack.** The scripts use Python, pandas, and NumPy for data preparation; Matplotlib and Seaborn for visualization; and scikit-learn, XGBoost, and Category Encoders for modeling.

The standalone scripts have additional dependencies. To reproduce the original analyses, activate the Python environment and run:

```bash
python -m pip install -r requirements-research.txt
python game_data_eda.py               # Sales distributions, trends, and correlations
python game_regression_original.py    # Six regressors trained on raw sales
python game_regression_all.py         # Six regressors trained on log-transformed sales
```

**Reported result.** The [short report](Report/ML_Report_Short_Versions.pdf) identifies Gradient Boosting as the strongest model in the reported comparison, with a test R² of **0.7159**. The [full report](Report/ML_Report_Original.pdf) includes regression plots and feature importance analysis. The research scripts use regional shares derived from observed global sales, so this score describes the historical experiment. The dashboard’s separate [model evaluation](#model-and-units) uses later release years and excludes sales-derived inputs.

**Author:** Ananyo Sen
