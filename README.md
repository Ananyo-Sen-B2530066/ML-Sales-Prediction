# Sales Atlas | Video Game Sales Analysis and Prediction

How did game sales differ across platforms and regions, and how accurately can a release’s sales be estimated before launch? **Sales Atlas** explores both questions through an interactive dashboard and a machine learning study of 16,598 game-platform releases.

[Read the short research report](Report/ML_Report_Short_Versions.pdf) · [View the full analysis and figures](Report/ML_Report_Original.pdf) · [Run the dashboard locally](#run-locally)

## Sales Atlas dashboard

The dashboard pairs a React and Plotly interface with a FastAPI backend. Both views use the [Video Game Sales dataset](https://www.kaggle.com/datasets/gregorut/videogamesales).

- **Sales Overview:** Filter by platform, genre, publisher, and release year. Compare regional sales in a donut chart, rank platforms or genres, and sort the release table. The trend chart groups lifetime sales by **release year**; it does not show copies purchased in each calendar year.
- **Predict Sales:** Enter a year, platform, genre, and publisher to estimate copies sold. Compare the result with a histogram of earlier releases on the same platform and in the same genre. The dashboard shows the model’s average error alongside a median-sales baseline.

### What the models found

| Experiment | Result | Interpretation |
| --- | --- | --- |
| Historical study: compare six regressors | Gradient Boosting achieved the highest reported test R², **0.7159**. | The models used observed regional sales shares, which are unavailable before launch. |
| Dashboard: estimate sales from a release profile | On 3,886 held-out releases from 2011–2020, the random forest’s mean absolute error was **about 421,000 copies**, versus **444,000** for the training-set median. | The release profile improved on the baseline, but individual estimates can still be far from actual sales. |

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
├── pyproject.toml                 # Vercel entry point and build command
├── requirements.txt               # Dashboard and prediction model
├── requirements-research.txt      # Dashboard dependencies plus research libraries
├── .gitignore
└── README.md
```

## Run locally

Prerequisites: Python 3.11+, Node.js 22.12+, and npm.

```bash
git clone https://github.com/Ananyo-Sen-B2530066/ML-Sales-Prediction.git
cd ML-Sales-Prediction
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python -m dashboard.train
npm ci --prefix frontend
npm run build --prefix frontend
python -m uvicorn dashboard.api:app --port 8000
```

Open [the dashboard](http://localhost:8000) or [the interactive API docs](http://localhost:8000/docs). On subsequent runs, activate the environment and run the Uvicorn command. Retrain after changing the dataset or model; rebuild after changing the frontend.

## Vercel deployment

The frontend and API share one deployment. [Import the repository into Vercel](https://vercel.com/new) with the **FastAPI** preset and the **repository root** as the root directory. Leave the build command and output directory overrides unset. No application environment variables or API keys are required.

[`pyproject.toml`](pyproject.toml) identifies `dashboard.api:app` as the entry point. Its build command installs the locked frontend dependencies, builds the dashboard into `frontend/dist/`, and trains the model into `dashboard/sales_model.joblib`. Predictions use that saved model rather than retraining on each request.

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
