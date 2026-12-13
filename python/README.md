# ad-math-utils (Python)

Python side of [`ad-math-utils`](../README.md). Zero dependencies, Python 3.9+.

```bash
pip install "git+https://github.com/HMadae/ad-math-utils.git#subdirectory=python"
```

```python
from ad_math_utils import break_even_roas, target_cpa, sample_size_for_ad_test

break_even_roas(0.40)                    # 2.5
target_cpa(60, 0.40, 0.10)               # 18.0
sample_size_for_ad_test(0.03, 0.20)      # SampleSize(per_variant=13914, ...)
```

The same four questions and the same numbers are available in JavaScript/TypeScript
in the repository root. Result keys are snake_case in both languages.

```bash
cd python
python3 -m pytest -q
```

MIT licensed.
