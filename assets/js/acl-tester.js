// R1-Core packet tester: evaluates a packet against the real lab config using
// wildcard-mask matching, in the same order IOS would.
(function () {
  "use strict";

  var form = document.getElementById("acl-form");
  if (!form) return;

  function toInt(ip) {
    var p = ip.trim().split(".");
    if (p.length !== 4) return null;
    var n = 0;
    for (var i = 0; i < 4; i++) {
      if (!/^\d{1,3}$/.test(p[i])) return null;
      var o = Number(p[i]);
      if (o > 255) return null;
      n = n * 256 + o;
    }
    return n >>> 0;
  }
  // IOS wildcard: 0 bits must match, 1 bits are ignored.
  function wcMatch(ip, net, wc) {
    var care = (~toInt(wc)) >>> 0;
    return ((ip & care) >>> 0) === ((toInt(net) & care) >>> 0);
  }

  var SUBNETS = [
    { name: "VLAN 10 Engineering", net: "172.16.10.0", wc: "0.0.0.63", iface: "Gi0/0/0.10", acl: null },
    { name: "VLAN 20 HR & Finance", net: "172.16.10.64", wc: "0.0.0.31", iface: "Gi0/0/0.20", acl: null },
    { name: "VLAN 30 Guest Wi-Fi", net: "172.16.10.96", wc: "0.0.0.31", iface: "Gi0/0/0.30", acl: "RESTRICT-GUEST" },
    { name: "VLAN 99 IT Management", net: "172.16.99.0", wc: "0.0.0.15", iface: "Gi0/0/0.99", acl: null }
  ];
  var ROUTER_IPS = ["172.16.10.1", "172.16.10.65", "172.16.10.97", "172.16.99.1"];

  var ACLS = {
    "RESTRICT-GUEST": [
      { seq: 10, action: "deny", src: ["172.16.10.96", "0.0.0.31"], dst: ["172.16.10.64", "0.0.0.31"], text: "deny ip 172.16.10.96 0.0.0.31 172.16.10.64 0.0.0.31 log" },
      { seq: 20, action: "deny", src: ["172.16.10.96", "0.0.0.31"], dst: ["172.16.99.0", "0.0.0.15"], text: "deny ip 172.16.10.96 0.0.0.31 172.16.99.0 0.0.0.15 log" },
      { seq: 30, action: "permit", src: null, dst: null, text: "permit ip any any" }
    ],
    "VTY-ADMIN-ONLY": [
      { seq: 10, action: "permit", src: ["172.16.99.0", "0.0.0.15"], dst: null, text: "permit 172.16.99.0 0.0.0.15" },
      { seq: 20, action: "deny", src: null, dst: null, text: "deny any log" }
    ]
  };

  var srcInput = document.getElementById("acl-src");
  var dstSelect = document.getElementById("acl-dst");
  var out = document.getElementById("acl-result");

  function findSubnet(ip) {
    for (var i = 0; i < SUBNETS.length; i++) {
      if (wcMatch(ip, SUBNETS[i].net, SUBNETS[i].wc)) return SUBNETS[i];
    }
    return null;
  }

  function evalAcl(name, src, dst) {
    var trace = [];
    var rules = ACLS[name];
    for (var i = 0; i < rules.length; i++) {
      var r = rules[i];
      var hit = (!r.src || wcMatch(src, r.src[0], r.src[1])) && (!r.dst || wcMatch(dst, r.dst[0], r.dst[1]));
      trace.push({ seq: r.seq, text: r.text, hit: hit, action: r.action });
      if (hit) return { action: r.action, trace: trace };
    }
    trace.push({ seq: "implicit", text: "deny any (implicit)", hit: true, action: "deny" });
    return { action: "deny", trace: trace };
  }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function render(verdict, title, explain, traces) {
    out.className = "verdict " + verdict;
    out.replaceChildren();
    out.appendChild(el("p", "verdict-title", title));
    out.appendChild(el("p", null, explain));
    traces.forEach(function (t) {
      out.appendChild(el("p", "trace-head", t.label));
      var ul = el("ul", "trace");
      t.rows.forEach(function (row) {
        var li = el("li", row.hit ? "hit" : "skip");
        var res = el("span", "res " + (row.hit ? row.action : ""), row.hit ? (row.action === "deny" ? "DENY" : "PERMIT") : "no match");
        li.appendChild(res);
        li.appendChild(el("span", null, row.seq + " " + row.text));
        ul.appendChild(li);
      });
      out.appendChild(ul);
    });
  }

  function run(e) {
    if (e) e.preventDefault();
    var srcText = srcInput.value;
    var src = toInt(srcText);
    var opt = dstSelect.options[dstSelect.selectedIndex];
    var dst = toInt(opt.value);
    var port = opt.getAttribute("data-port");

    if (src === null) {
      srcInput.setAttribute("aria-invalid", "true");
      render("deny", "Enter a valid IPv4 address", "Use four numbers from 0 to 255 separated by dots, for example 172.16.10.105.", []);
      return;
    }
    srcInput.removeAttribute("aria-invalid");

    var ingress = findSubnet(src);
    if (!ingress) {
      render("deny", "No interface on R1-Core serves that address",
        "The source is outside every VLAN in this design, so the packet would never arrive on a router sub-interface. Try an address in 172.16.10.0/24 or 172.16.99.0/28.", []);
      return;
    }
    if (ROUTER_IPS.indexOf(srcText.trim()) !== -1) {
      render("deny", "That address is the router itself",
        srcText.trim() + " is the gateway on " + ingress.iface + ". Pick a host address instead.", []);
      return;
    }

    var dstSubnet = findSubnet(dst);
    if (dstSubnet === ingress && ROUTER_IPS.indexOf(opt.value) === -1) {
      render("permit", "Permitted: switched inside " + ingress.name,
        "Source and destination share a VLAN, so the switch delivers the frame directly. The router and its ACLs never see it, which is why segmentation has to happen at the VLAN boundary.", []);
      return;
    }

    var traces = [];
    if (ingress.acl) {
      var a = evalAcl(ingress.acl, src, dst);
      traces.push({ label: ingress.acl + " inbound on " + ingress.iface, rows: a.trace });
      if (a.action === "deny") {
        render("deny", "Dropped at " + ingress.iface,
          "The packet arrives from " + ingress.name + " and matches a deny entry before it can be routed. Lateral movement is blocked and the hit is logged.", traces);
        return;
      }
    }

    var toVty = ROUTER_IPS.indexOf(opt.value) !== -1 && port === "22";
    if (toVty) {
      var v = evalAcl("VTY-ADMIN-ONLY", src, dst);
      traces.push({ label: "access-class VTY-ADMIN-ONLY in, line vty 0 4", rows: v.trace });
      if (v.action === "deny") {
        render("deny", "SSH refused by the VTY lines",
          "Routing allowed the packet to reach R1-Core, but the VTY access-class only accepts management sessions from VLAN 99. The login attempt is rejected and logged.", traces);
      } else {
        render("permit", "SSH session allowed",
          "The source is in the IT Management VLAN, so VTY-ADMIN-ONLY permits it. Transport is SSH only, with local credentials.", traces);
      }
      return;
    }

    var note = ingress.acl
      ? "It passes " + ingress.acl + " and is routed to its destination."
      : "No inbound ACL is applied on " + ingress.iface + ", so R1-Core routes it. In production I would add an ACL here too; see what I'd harden next.";
    render("permit", "Permitted: routed from " + ingress.name, note, traces);
  }

  form.addEventListener("submit", run);
  dstSelect.addEventListener("change", run);
  document.querySelectorAll("[data-preset]").forEach(function (b) {
    b.addEventListener("click", function () {
      var parts = b.getAttribute("data-preset").split("|");
      srcInput.value = parts[0];
      dstSelect.value = parts[1];
      run();
    });
  });
  run();
})();
