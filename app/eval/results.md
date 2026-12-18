# Evaluation results (synthetic data)

Good pairs: 83 ± 9.6 (min 63, max 97). Poor pairs: 2.2 ± 2.1 (min 0, max 7).

ROC-AUC 1; per component: skills 1, semantic 1, keywords 1.
Best threshold 8: accuracy 1. Intended job ranked first for 10/10 resumes (10 x 10 matrix).

| Resume | Job | Label | Overall | Skills | Semantic | Keywords |
|---|---|---|---:|---:|---:|---:|
| r-frontend | j-frontend | good | 78 | 84 | 54 | 100 |
| r-java-backend | j-java-backend | good | 82 | 88 | 63 | 100 |
| r-data-analyst | j-data-analyst | good | 92 | 89 | 90 | 100 |
| r-data-scientist | j-data-scientist | good | 63 | 80 | 19 | 97 |
| r-ml-engineer | j-ml-engineer | good | 78 | 87 | 53 | 100 |
| r-devops | j-devops | good | 93 | 93 | 88 | 100 |
| r-android | j-android | good | 83 | 84 | 71 | 100 |
| r-qa | j-qa | good | 81 | 72 | 77 | 100 |
| r-security | j-security | good | 97 | 100 | 90 | 100 |
| r-uiux | j-uiux | good | 83 | 83 | 72 | 100 |
| r-frontend | j-security | poor | 0 | 0 | 0 | 0 |
| r-java-backend | j-uiux | poor | 2 | 0 | 0 | 7 |
| r-data-analyst | j-android | poor | 1 | 0 | 0 | 4 |
| r-data-scientist | j-devops | poor | 2 | 3 | 0 | 2 |
| r-ml-engineer | j-qa | poor | 4 | 8 | 0 | 5 |
| r-devops | j-data-analyst | poor | 3 | 6 | 0 | 2 |
| r-android | j-data-scientist | poor | 0 | 0 | 0 | 1 |
| r-qa | j-uiux | poor | 1 | 0 | 0 | 3 |
| r-security | j-frontend | poor | 2 | 0 | 0 | 8 |
| r-uiux | j-java-backend | poor | 7 | 0 | 7 | 20 |

## Hardest negatives (10 x 10 matrix)

| Resume | Right job | Best wrong job | Score | Margin |
|---|---:|---|---:|---:|
| r-frontend | 78 | j-uiux | 22 | 56 |
| r-java-backend | 82 | j-devops | 27 | 55 |
| r-data-analyst | 92 | j-data-scientist | 26 | 66 |
| r-data-scientist | 63 | j-data-analyst | 37 | 26 |
| r-ml-engineer | 78 | j-data-scientist | 27 | 51 |
| r-devops | 93 | j-ml-engineer | 24 | 69 |
| r-android | 83 | j-java-backend | 14 | 69 |
| r-qa | 81 | j-data-analyst | 19 | 62 |
| r-security | 97 | j-qa | 12 | 85 |
| r-uiux | 83 | j-frontend | 22 | 61 |
