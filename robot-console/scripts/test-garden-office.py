"""Exercise the office and family endpoints against a disposable venue."""
import json
import subprocess
import sys
from pathlib import Path
from tempfile import TemporaryDirectory

script = Path(__file__).with_name("garden-actions.py").resolve()


def call(action, role="", **data):
    payload = {"payload": {"a": action, **data}, "actor": role, "admin": role == "director"}
    result = subprocess.check_output([sys.executable, "-I", script], cwd=folder,
                                     input=json.dumps(payload).encode())
    return json.loads(result)


with TemporaryDirectory() as folder:
    root = Path(folder)
    games = [dict(n=str(i), t=str(i), k="小班", q=["问", "甲", "乙", "丙"]) for i in range(1, 5)]
    cfg = dict(keys={"小班": "sample", "中班": "second"}, xy=[[10*i,20] for i in range(6)],
               revision=0, codes=[str(i) for i in range(6)], confirmed=False)
    (root / "data.json").write_text(json.dumps([games, []]))
    (root / "config.json").write_text(json.dumps(cfg))
    assert "error" in call("stats", "teacher")
    assert "correct" not in call("info")["g"][0]
    mine = call("apply", "teacher", name="陈老师", classes=["小班"])["mine"]
    assert "error" in call("review", "teacher", id=mine["id"], status="approved", classes=["小班"])
    call("review", "director", id=mine["id"], status="approved", classes=["小班"], revision=0, rev=1)
    assert call("stats", "teacher", asClass="中班")["teacher"] == "小班"
    assert "error" in call("overview", "teacher")
    assert call("stats", key="sample")["codes"] == []
    user = call("join", name="测试", cl="小班")["u"]
    assert call("scan", u=user, code="0")["p"]["goal"] == 4
    settings = dict(name="活动", classes=["小班"], date="", goal=1)
    call("school", "director", sizes={"小班": 23}, school="幼儿园", rev=2, revision=0, **settings)
    assert call("state", u=user)["p"]["goal"] == 4
    settings["name"] = "彩排"
    event = call("createEvent", "director", rev=3, revision=1, **settings)["id"]
    assert call("state", event=event, u=user)["p"] is None
    assert "error" in call("join", name="彩排", cl="小班", event=event)
    call("status", "director", event=event, revision=0, rev=4, status="open")
    assert "error" in call("join", name="测试", cl="中班", event=event)
    codes = call("stats", "director", event=event)["codes"]
    assert not set(codes).intersection(cfg["codes"])
    family = call("join", name="彩排", cl="小班", event=event)["u"]
    args = dict(event=event, u=family)
    assert "error" in call("scan", code="0", **args)
    for i in [0,1]:
        assert "error" not in call("scan", code=codes[i], **args)
    call("answer", n=1, v=1, **args)
    assert call("scan", code=codes[-1], **args)["p"]["end"]
    call("vote", n=1, **args)
    assert len(call("again", **args)["p"]["history"]) == 1
    pin = call("transfer", **args)["pin"]
    assert call("resume", event=event, pin=pin)["u"] == family
    assert "error" in call("resume", event=event, pin=pin)
    assert "name" not in call("overview", "director", event=event)["rows"][0]
    assert call("stats", "director")["codes"] == cfg["codes"]
    call("review", "director", id=mine["id"], status="disabled", revision=1, rev=4)
    assert "error" in call("stats", "teacher")
    print("Garden permissions, event isolation, recovery and repeat visits passed.")

