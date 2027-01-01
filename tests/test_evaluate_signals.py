"""Tests for the weekly calibration on the server signals (scripts/evaluate.py, signals_mode), offline.

calibrate() is replaced by a fixed model, so the tests decide which scoring wins: new weights are
saved only if they detect the most within the false-alarm targets, the weights in use included."""
import csv
import json

import scripts.evaluate as ev
from scripts.collect_signals import FIELDS

# Five lookup days: split_by_day keeps three for training, one for validation, one for the test
DAYS = ["2026-11-01", "2026-11-02", "2026-11-03", "2026-11-04", "2026-11-05"]
# Warns (yellow) only when the server found a fresh TLS certificate
LEARNED = {"bias": -5.0, "weights": {"tls": 10.0}, "thresholds": {"red": 101, "yellow": 50},
           "l2": 0.01, "val_recall_yellow": 1.0, "targets": {"red_fpr": 0.0005, "yellow_fpr": 0.003}}
# Weights in use that never warn: they meet the targets but detect nothing
SILENT = {"bias": -10.0, "weights": {}, "thresholds": {"red": 101, "yellow": 99}}


def write_signals(folder):
    """Each day: 3 old benign sites, 3 phishing sites created that day with a certificate issued that
    day (domain_age and tls), and 1 benign site created that day with an old certificate (domain_age
    only). The hand-written points warn on that last one, so they miss the false-alarm targets."""
    with open(folder / "signals.csv", "w", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=FIELDS)
        w.writeheader()
        for i, day in enumerate(DAYS):
            for n in range(3):
                w.writerow({"url": f"http://oldsite{i}{n}.com/", "label": "benign", "looked_up": day,
                            "registered_domain": "", "created": "2010-01-01", "tls": "valid", "cert_issued": "2026-01-01"})
                w.writerow({"url": f"http://newshop{i}{n}.com/", "label": "phishing", "looked_up": day,
                            "registered_domain": "", "created": day, "tls": "valid", "cert_issued": day})
            w.writerow({"url": f"http://newcafe{i}.com/", "label": "benign", "looked_up": day,
                        "registered_domain": "", "created": day, "tls": "valid", "cert_issued": "2026-01-01"})


def run(monkeypatch, tmp_path, in_use):
    write_signals(tmp_path)
    monkeypatch.setattr(ev, "EVAL", tmp_path)
    monkeypatch.setattr(ev, "WEIGHTS_FILE", tmp_path / "weights.json")
    monkeypatch.setattr(ev, "WEIGHTS", in_use)
    monkeypatch.setattr(ev, "calibrate", lambda *args, **kwargs: dict(LEARNED))
    ev.signals_mode(save_weights=True)


def test_new_weights_that_detect_more_are_saved(monkeypatch, tmp_path, capsys):
    run(monkeypatch, tmp_path, in_use=SILENT)
    assert "Saved" in capsys.readouterr().out
    assert json.loads((tmp_path / "weights.json").read_text())["weights"] == {"tls": 10.0}


def test_new_weights_that_only_tie_the_ones_in_use_are_not_saved(monkeypatch, tmp_path, capsys):
    run(monkeypatch, tmp_path, in_use=dict(LEARNED))
    assert "Not saved: weights in use does best" in capsys.readouterr().out
    assert not (tmp_path / "weights.json").exists()
