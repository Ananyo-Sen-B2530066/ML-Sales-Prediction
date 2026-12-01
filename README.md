# Sales Atlas: Video Game Sales Dashboard

Sales Atlas explores 16,598 game-platform releases from the [Video Game Sales dataset](https://www.kaggle.com/datasets/gregorut/videogamesales) and estimates lifetime global sales for a game profile. FastAPI serves the prediction model and a React dashboard with interactive Plotly charts.

- **Sales Overview:** Filter by platform, genre, publisher, and release year. Compare regional sales in a donut chart, rank platforms or genres, and sort the release table. The trend chart groups lifetime sales by **release year**; it does not show copies purchased in each calendar year.
- **Predict Sales:** Enter a year, platform, genre, and publisher to estimate copies sold. Compare the result with a histogram of earlier releases on the same platform and in the same genre. The dashboard shows the model’s average error alongside a median-sales baseline.

## Run locally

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

The standalone scripts have additional dependencies. To reproduce the original analyses, activate the Python environment and run:

```bash
python -m pip install -r requirements-research.txt
python game_data_eda.py               # Sales distributions, trends, and correlations
python game_regression_original.py    # Six regressors trained on raw sales
python game_regression_all.py         # Six regressors trained on log-transformed sales
```

The regression scripts use regional shares derived from observed global sales, so their scores are not measures of pre-release prediction accuracy. The original project reports are in [`Report/`](Report/).

**Author:** Ananyo Sen
