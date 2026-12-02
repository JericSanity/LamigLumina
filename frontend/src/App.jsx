import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Snowflake, LayoutDashboard, CalendarDays, Wind, Users, LogOut,
  Plus, Search, RefreshCw, Menu, X, Clock3, MapPin, CheckCircle2,
  AlertCircle, Wrench, Trash2, Pencil, UserRound, ChevronRight, Eye, EyeOff
} from "lucide-react";
import { api } from "./api";

const dateLabel = (value) => value ? new Date(`${value}T00:00:00`).toLocaleDateString() : "—";
const timeLabel = (value) => value ? String(value).slice(0, 5) : "—";
const titleCase = (s = "") => s.replaceAll("_", " ").replace(/\b\w/g, c => c.toUpperCase());

function App() {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(sessionStorage.getItem("ll_user")); } catch { return null; }
  });
  const [page, setPage] = useState("dashboard");
  const [authMode, setAuthMode] = useState("login");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [units, setUnits] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [technicians, setTechnicians] = useState([]);
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState(null);

  const role = user?.role;
  const isDispatcher = role === "dispatcher";
  const isCustomer = role === "customer";
  const isTechnician = role === "technician";

  const loadData = useCallback(async () => {
    if (!user) return;
    setError("");
    try {
      const results = await Promise.allSettled([
        api.units(), api.bookings(), api.technicians()
      ]);
      if (results[0].status === "fulfilled") setUnits(results[0].value.data || []);
      if (results[1].status === "fulfilled") setBookings(results[1].value.data || []);
      if (results[2].status === "fulfilled") setTechnicians(results[2].value.data || []);
      const failures = results.filter(x => x.status === "rejected");
      if (failures.length === 3) setError(failures[0].reason.message);
    } catch (e) { setError(e.message); }
  }, [user]);

  useEffect(() => { loadData(); }, [loadData]);

  async function handleAuth(e) {
    e.preventDefault(); setBusy(true); setError("");
    const fd = new FormData(e.currentTarget);
    const payload = Object.fromEntries(fd.entries());
    try {
      if (authMode === "register") {
        await api.register(payload);
        setNotice("Account created. You can now sign in.");
        setAuthMode("login");
      } else {
        const result = await api.login(payload);
        setUser(result.user);
        sessionStorage.setItem("ll_user", JSON.stringify(result.user));
        setPage("dashboard");
      }
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }

  async function logout() {
    try { await api.logout(); } catch {}
    sessionStorage.removeItem("ll_user"); setUser(null); setPage("dashboard");
  }

  async function runAction(action, successMessage) {
    setBusy(true); setError(""); setNotice("");
    try { await action(); setModal(null); setNotice(successMessage); await loadData(); }
    catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }

  const nav = [
    { id: "dashboard", label: "Overview", icon: LayoutDashboard },
    { id: "bookings", label: isTechnician ? "My assigned jobs" : "Bookings", icon: CalendarDays },
    ...(isCustomer || isDispatcher ? [{ id: "units", label: "Aircon units", icon: Wind }] : []),
    ...(isDispatcher ? [{ id: "technicians", label: "Technicians", icon: Users }] : [])
  ];

  const filteredUnits = useMemo(() => units.filter(x =>
    `${x.brand} ${x.model} ${x.location}`.toLowerCase().includes(search.toLowerCase())
  ), [units, search]);
  const filteredBookings = useMemo(() => bookings.filter(x =>
    `${x.customer_name || ""} ${x.brand || ""} ${x.model || ""} ${x.service_type || ""} ${x.status || ""}`.toLowerCase().includes(search.toLowerCase())
  ), [bookings, search]);
  const filteredTechs = useMemo(() => technicians.filter(x =>
    `${x.full_name || ""} ${x.specialization || ""} ${x.email || ""}`.toLowerCase().includes(search.toLowerCase())
  ), [technicians, search]);

  if (!user) return <AuthScreen mode={authMode} setMode={setAuthMode} onSubmit={handleAuth} busy={busy} error={error} notice={notice} />;

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileOpen ? "sidebar-open" : ""}`}>
        <div className="brand"><div className="brand-icon"><Snowflake size={23}/></div><div><strong>LamigLumina</strong><small>AIRCON SERVICES</small></div><button className="mobile-close" onClick={() => setMobileOpen(false)}><X/></button></div>
        <div className="workspace-label">WORKSPACE</div>
        <nav>{nav.map(item => <button key={item.id} className={`nav-link ${page === item.id ? "active" : ""}`} onClick={() => {setPage(item.id);setSearch("");setMobileOpen(false);}}><item.icon size={18}/><span>{item.label}</span>{page === item.id && <ChevronRight size={16} className="nav-arrow"/>}</button>)}</nav>
        <div className="sidebar-bottom"><div className="support-card"><div className="support-icon"><Snowflake size={18}/></div><b>Keep your air fresh.</b><p>Stay on top of every service appointment.</p></div><button className="logout-btn" onClick={logout}><LogOut size={17}/> Sign out</button></div>
      </aside>

      <main className="main-area">
        <header className="topbar"><button className="mobile-menu" onClick={() => setMobileOpen(true)}><Menu/></button><div className="breadcrumb">Workspace <span>/</span> <b>{titleCase(page)}</b></div><div className="top-user"><div className="avatar">{user.full_name?.[0]?.toUpperCase() || "U"}</div><div><b>{user.full_name}</b><small>{titleCase(role)}</small></div></div></header>
        <div className="page-content">
          <div className="page-heading"><div><div className="eyebrow">LAMIGLUMINA SERVICE PORTAL</div><h1>{page === "dashboard" ? `Good day, ${user.full_name?.split(" ")[0] || "there"}` : titleCase(page)}</h1><p>{pageDescription(page, role)}</p></div><button className="btn btn-light" onClick={loadData}><RefreshCw size={16}/> Refresh</button></div>
          {error && <div className="alert alert-error"><AlertCircle size={18}/>{error}<button onClick={() => setError("")}>×</button></div>}
          {notice && <div className="alert alert-success"><CheckCircle2 size={18}/>{notice}<button onClick={() => setNotice("")}>×</button></div>}
          {page === "dashboard" && <Dashboard user={user} units={units} bookings={bookings} technicians={technicians} setPage={setPage}/>}
          {page === "units" && <UnitsPage units={filteredUnits} customer={isCustomer} search={search} setSearch={setSearch} onAdd={() => setModal({type:"unit"})} onEdit={x => setModal({type:"unit", item:x})} onDelete={x => window.confirm("Delete this aircon unit?") && runAction(() => api.deleteUnit(x.id), "Aircon unit deleted.")}/>}
          {page === "bookings" && <BookingsPage bookings={filteredBookings} units={units} technicians={technicians} role={role} search={search} setSearch={setSearch} onAdd={() => setModal({type:"booking"})} onEdit={x => setModal({type:"booking", item:x})} onDelete={x => window.confirm("Delete this booking?") && runAction(() => api.deleteBooking(x.id), "Booking deleted.")} onStatus={(x,status) => runAction(() => api.updateBooking({id:x.id,status}), "Job status updated.")}/>}
          {page === "technicians" && isDispatcher && <TechniciansPage technicians={filteredTechs} search={search} setSearch={setSearch} onAdd={() => setModal({type:"technician"})} onEdit={x => setModal({type:"technician",item:x})} onDelete={x => window.confirm("Delete this technician?") && runAction(() => api.deleteTechnician(x.id), "Technician deleted.")}/>}
        </div>
      </main>
      {modal && <Modal modal={modal} units={units} technicians={technicians} role={role} busy={busy} onClose={() => setModal(null)} onSubmit={async data => {
        if (modal.type === "unit") return runAction(() => modal.item ? api.updateUnit({...data,id:modal.item.id}) : api.addUnit(data), modal.item ? "Aircon unit updated." : "Aircon unit added.");
        if (modal.type === "booking") return runAction(() => modal.item ? api.updateBooking({...data,id:modal.item.id}) : api.addBooking(data), modal.item ? "Booking updated." : "Booking request submitted.");
        if (modal.type === "technician") return runAction(() => modal.item ? api.updateTechnician({...data,id:modal.item.id}) : api.addTechnician(data), modal.item ? "Technician updated." : "Technician created.");
      }}/>}
    </div>
  );
}

function pageDescription(page, role) {
  if (page === "dashboard") return "Here is what's happening with your aircon service operations.";
  if (page === "units") return "Manage registered air-conditioning units and their service schedules.";
  if (page === "bookings") return role === "technician" ? "Review and update the jobs assigned to you." : "Track service requests, schedules, and technician assignments.";
  return "Manage your service team and technician availability.";
}

function AuthScreen({mode,setMode,onSubmit,busy,error,notice}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const demoAccounts = [
    { role: "Dispatcher", email: "occ.bernales.lordjeric@gmail.com", password: "Bernales123" },
    { role: "Technician", email: "Kyla@gmail.com", password: "Bernales123" },
    { role: "User", email: "Mark@gmail.com", password: "Bernales123" }
  ];
  const useAccount = (account) => {
    setEmail(account.email);
    setPassword(account.password);
  };

  return <div className="auth-layout"><div className="auth-showcase"><div className="auth-brand"><div className="brand-icon"><Snowflake/></div><b>LamigLumina</b></div><div className="showcase-copy"><span className="eyebrow">COMFORT STARTS HERE</span><h1>Cool air.<br/><em>Clear schedules.</em></h1><p>A simpler way to request, manage, and deliver reliable air-conditioning services.</p><div className="showcase-points"><span><CheckCircle2/> Organized appointments</span><span><CheckCircle2/> Reliable service tracking</span><span><CheckCircle2/> Smarter maintenance reminders</span></div></div><div className="showcase-footer">AIRCON SERVICE BOOKING PLATFORM · 2026</div></div><div className="auth-panel"><div className="auth-panel-content"><form className="auth-form" onSubmit={onSubmit}><div className="eyebrow">WELCOME TO LAMIGLUMINA</div><h2>{mode === "login" ? "Sign in to your account" : "Create your account"}</h2><p className="muted">{mode === "login" ? "Enter your details to continue to your workspace." : "Register as a customer to manage your aircon units."}</p>{error && <div className="alert alert-error">{error}</div>}{notice && <div className="alert alert-success">{notice}</div>}{mode === "register" && <Field label="Full name" name="full_name" placeholder="Your full name" required/>}<Field label="Email address" name="email" type="email" value={email} onChange={setEmail} placeholder="you@example.com" required/><Field label="Password" name="password" type={showPassword ? "text" : "password"} value={password} onChange={setPassword} placeholder="At least 8 characters" required>
  <div className="password-input-wrap"><input name="password" type={showPassword ? "text" : "password"} value={password} onChange={e => setPassword(e.target.value)} placeholder="At least 8 characters" required/><button type="button" className="password-visibility-btn" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? "Hide password" : "Show password"} title={showPassword ? "Hide password" : "Show password"}>{showPassword ? <EyeOff size={17}/> : <Eye size={17}/>}</button></div>
</Field><button className="btn btn-primary full-btn" disabled={busy}>{busy ? "Please wait..." : mode === "login" ? "Sign in" : "Create account"}</button><p className="auth-switch">{mode === "login" ? "New to LamigLumina?" : "Already have an account?"} <button type="button" onClick={() => setMode(mode === "login" ? "register" : "login")}>{mode === "login" ? "Create an account" : "Sign in"}</button></p></form>
          {mode === "login" && <section className="demo-accounts" aria-label="LamigLumina demo accounts"><div className="demo-accounts-heading"><div><span className="eyebrow">ADVISER ACCESS</span><h3>LamigLumina Accounts</h3></div><span className="demo-tag">Demo access</span></div><p className="demo-description">Select an account to automatically fill the sign-in form.</p><div className="demo-account-list">{demoAccounts.map(account => <div className="demo-account" key={account.role}><div className="demo-account-info"><b>{account.role}</b><span>{account.email}</span><small>Password: {account.password}</small></div><button type="button" className="demo-use-btn" onClick={() => useAccount(account)}>Use account</button></div>)}</div><p className="demo-warning">These shared demo credentials are visible to anyone who can access this login page. Change them before using this system with real accounts.</p></section>}
        </div></div></div>;
}

function Field({label,name,type="text",value,onChange,placeholder,required=true,children}) {
  return <label className="field"><span>{label}</span>{children || <input name={name} type={type} value={value ?? ""} onChange={onChange ? e => onChange(e.target.value) : undefined} defaultValue={onChange ? undefined : value ?? ""} placeholder={placeholder} required={required}/>}</label>;
}
function Stat({label,value,icon:Icon,tone,sub}) {
  return <div className="stat-card"><div className={`stat-icon ${tone}`}><Icon size={20}/></div><div><span>{label}</span><strong>{value}</strong><small>{sub}</small></div></div>;
}
function Dashboard({user,units,bookings,technicians,setPage}) {
  const upcoming = bookings.filter(b => !["completed","cancelled"].includes(b.status)).slice(0,5);
  const pending = bookings.filter(b => b.status === "pending").length;
  const stats = user.role === "customer" ? [
    ["My aircon units",units.length,Wind,"blue","Registered units"],
    ["Total bookings",bookings.length,CalendarDays,"purple","Service requests"],
    ["Upcoming services",bookings.filter(b=>!["completed","cancelled"].includes(b.status)).length,Clock3,"orange","Not yet completed"]
  ] : user.role === "technician" ? [
    ["Assigned jobs",bookings.length,Wrench,"blue","Jobs assigned to you"],
    ["In progress",bookings.filter(b=>b.status==="in_progress").length,Clock3,"orange","Currently working"],
    ["Completed",bookings.filter(b=>b.status==="completed").length,CheckCircle2,"green","Finished jobs"]
  ] : [
    ["Total bookings",bookings.length,CalendarDays,"blue","All service requests"],
    ["Pending requests",pending,Clock3,"orange","Awaiting assignment"],
    ["Technicians",technicians.length,Users,"purple","Registered team members"],
    ["Aircon units",units.length,Wind,"green","Registered units"]
  ];
  return <><div className={`stats-grid stats-${stats.length}`}>{stats.map(([l,v,i,t,s])=><Stat key={l} label={l} value={v} icon={i} tone={t} sub={s}/>)}</div><section className="panel"><div className="panel-heading"><div><h3>{user.role === "technician" ? "My assigned jobs" : "Recent bookings"}</h3><p>Keep track of upcoming service activity.</p></div><button className="text-btn" onClick={()=>setPage("bookings")}>View all <ChevronRight size={15}/></button></div>{upcoming.length ? <div className="table-wrap"><table><thead><tr><th>Service</th>{user.role !== "customer" && <th>Customer</th>}<th>Date & time</th><th>Status</th></tr></thead><tbody>{upcoming.map(b=><tr key={b.id}><td><b>{b.service_type}</b><small>{b.brand} {b.model}</small></td>{user.role !== "customer" && <td>{b.customer_name || "—"}</td>}<td>{dateLabel(b.booking_date)}<small>{timeLabel(b.start_time)} – {timeLabel(b.end_time)}</small></td><td><Status value={b.status}/></td></tr>)}</tbody></table></div> : <Empty title="No bookings yet" text="Bookings will appear here once a request has been submitted."/>}</section><div className="tip-strip"><div className="tip-icon"><Snowflake/></div><div><b>Maintenance tip</b><p>Regular aircon cleaning helps maintain cooling performance. Your next cleaning date is updated when a cleaning booking is completed.</p></div></div></>;
}
function Status({value}) { const v=value || "pending"; return <span className={`status status-${v}`}>{titleCase(v)}</span>; }
function Toolbar({search,setSearch,button,onClick}) { return <div className="toolbar"><div className="search-box"><Search size={17}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search records..."/></div>{button && <button className="btn btn-primary" onClick={onClick}><Plus size={17}/>{button}</button>}</div>; }
function Empty({title,text}) { return <div className="empty-state"><div className="empty-icon"><Wind/></div><b>{title}</b><p>{text}</p></div>; }

function Pagination({total,page,setPage}) {
  const pages = Math.max(1, Math.ceil(total / 20));
  if (total <= 20) return null;
  return <div className="pagination"><span>Showing {(page-1)*20+1}–{Math.min(page*20,total)} of {total}</span><div><button disabled={page===1} onClick={()=>setPage(page-1)}>Previous</button><b>{page} / {pages}</b><button disabled={page===pages} onClick={()=>setPage(page+1)}>Next</button></div></div>;
}
function UnitsPage({units,customer,search,setSearch,onAdd,onEdit,onDelete}) {
  const [page,setPage] = useState(1);
  const visible = units.slice((page-1)*20,page*20);
  return <section className="panel"><Toolbar search={search} setSearch={setSearch} button={customer ? "Add aircon unit" : null} onClick={onAdd}/>{units.length ? <><div className="table-wrap"><table><thead><tr><th>Aircon unit</th><th>Type</th><th>Location</th><th>Last service</th><th>Next cleaning</th>{customer && <th>Actions</th>}</tr></thead><tbody>{visible.map(x=><tr key={x.id}><td><b>{x.brand} {x.model}</b><small>Unit #{x.id}</small></td><td>{titleCase(x.unit_type)}</td><td><span className="inline-icon"><MapPin size={14}/>{x.location}</span></td><td>{dateLabel(x.last_service_date)}</td><td>{dateLabel(x.next_cleaning_date)}</td>{customer && <td><div className="actions"><button title="Edit" onClick={()=>onEdit(x)}><Pencil size={16}/></button><button title="Delete" className="danger-icon" onClick={()=>onDelete(x)}><Trash2 size={16}/></button></div></td>}</tr>)}</tbody></table></div><Pagination total={units.length} page={page} setPage={setPage}/></> : <Empty title="No aircon units found" text="Add an aircon unit or try a different search."/>}</section>;
}

function BookingsPage({bookings,units,technicians,role,search,setSearch,onAdd,onEdit,onDelete,onStatus}) {
  const [page,setPage] = useState(1);
  const visible = bookings.slice((page-1)*20,page*20);
  const dispatcher = role === "dispatcher", customer = role === "customer", tech = role === "technician";
  return <section className="panel"><Toolbar search={search} setSearch={setSearch} button={customer ? "Request booking" : null} onClick={onAdd}/>{bookings.length ? <><div className="table-wrap"><table><thead><tr><th>Booking</th>{!customer && <th>Customer</th>}<th>Schedule</th>{dispatcher && <th>Technician</th>}<th>Status</th><th>Actions</th></tr></thead><tbody>{visible.map(b=><tr key={b.id}><td><b>{titleCase(b.service_type)}</b><small>{b.brand} {b.model} · #{b.id}</small></td>{!customer && <td>{b.customer_name || "—"}</td>}<td>{dateLabel(b.booking_date)}<small>{timeLabel(b.start_time)} – {timeLabel(b.end_time)}</small></td>{dispatcher && <td>{b.technician_name || <span className="muted">Unassigned</span>}</td>}<td><Status value={b.status}/></td><td><div className="actions">{dispatcher && <><button title="Manage booking" onClick={()=>onEdit(b)}><Pencil size={16}/></button><button title="Delete" className="danger-icon" onClick={()=>onDelete(b)}><Trash2 size={16}/></button></>}{tech && b.status === "confirmed" && <button className="mini-action" onClick={()=>onStatus(b,"in_progress")}>Start job</button>}{tech && b.status === "in_progress" && <button className="mini-action complete" onClick={()=>onStatus(b,"completed")}>Complete</button>}</div></td></tr>)}</tbody></table></div><Pagination total={bookings.length} page={page} setPage={setPage}/></> : <Empty title="No bookings found" text="There are no booking records to display yet."/>}</section>;
}

function TechniciansPage({technicians,search,setSearch,onAdd,onEdit,onDelete}) {
  const [page,setPage] = useState(1);
  const visible = technicians.slice((page-1)*20,page*20);
  return <section className="panel"><Toolbar search={search} setSearch={setSearch} button="Add technician" onClick={onAdd}/>{technicians.length ? <><div className="table-wrap"><table><thead><tr><th>Technician</th><th>Specialization</th><th>Contact</th><th>Availability</th><th>Actions</th></tr></thead><tbody>{visible.map(t=><tr key={t.id}><td><div className="person-cell"><div className="avatar small-avatar">{t.full_name?.[0] || "T"}</div><div><b>{t.full_name}</b><small>{t.email}</small></div></div></td><td>{t.specialization}</td><td>{t.contact_number}</td><td><Status value={t.availability_status}/></td><td><div className="actions"><button onClick={()=>onEdit(t)}><Pencil size={16}/></button><button className="danger-icon" onClick={()=>onDelete(t)}><Trash2 size={16}/></button></div></td></tr>)}</tbody></table></div><Pagination total={technicians.length} page={page} setPage={setPage}/></> : <Empty title="No technicians found" text="Create a technician profile to get started."/>}</section>;
}

function Modal({modal,units,technicians,role,busy,onClose,onSubmit}) {
  const item=modal.item, type=modal.type;
  function submit(e) {
    e.preventDefault();
    const data=Object.fromEntries(new FormData(e.currentTarget).entries());
    if(type==="booking" && data.technician_id==="") data.technician_id=null;
    onSubmit(data);
  }
  return <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)onClose();}}><form className="modal" onSubmit={submit}><div className="modal-head"><div><span className="eyebrow">LAMIGLUMINA</span><h2>{item ? "Update" : "Add"} {type === "unit" ? "aircon unit" : type}</h2></div><button type="button" className="icon-btn" onClick={onClose}><X/></button></div>
    {type==="unit" && <><Field label="Brand" name="brand" value={item?.brand} placeholder="e.g. Daikin"/><Field label="Model" name="model" value={item?.model} placeholder="Model number"/><Field label="Unit type" name="unit_type" value={item?.unit_type} placeholder="e.g. Split Type"/><Field label="Installation location" name="location" value={item?.location} placeholder="e.g. Living room"/></>}
    {type==="booking" && <><Field label="Aircon unit" name="unit_id"><select name="unit_id" defaultValue={item?.unit_id || ""} required><option value="">Select your unit</option>{units.map(u=><option key={u.id} value={u.id}>{u.brand} {u.model} — {u.location}</option>)}</select></Field><Field label="Service type" name="service_type"><select name="service_type" defaultValue={item?.service_type || "cleaning"}><option value="cleaning">Cleaning</option><option value="repair">Repair</option><option value="installation">Installation</option><option value="inspection">Inspection</option></select></Field><Field label="Booking date" name="booking_date" type="date" value={item?.booking_date}/><div className="form-row"><Field label="Start time" name="start_time" type="time" value={item?.start_time}/><Field label="End time" name="end_time" type="time" value={item?.end_time}/></div>{role==="dispatcher" && <><Field label="Assign technician" name="technician_id"><select name="technician_id" defaultValue={item?.technician_id || ""}><option value="">Unassigned</option>{technicians.filter(t=>t.availability_status==="available").map(t=><option key={t.id} value={t.id}>{t.full_name} — {t.specialization}</option>)}</select></Field><Field label="Booking status" name="status"><select name="status" defaultValue={item?.status || "pending"}>{["pending","confirmed","in_progress","completed","cancelled"].map(s=><option key={s} value={s}>{titleCase(s)}</option>)}</select></Field></>}{role==="customer" && item?.notes && <input type="hidden" name="notes" value={item.notes}/>}<Field label="Notes (optional)" name="notes"><textarea name="notes" rows="3" defaultValue={item?.notes || ""} placeholder="Describe the issue or special instructions"/></Field></>}
    {type==="technician" && <>{!item && <><Field label="Full name" name="full_name" placeholder="Technician name"/><Field label="Email" name="email" type="email" placeholder="technician@example.com"/><Field label="Temporary password" name="password" type="password" placeholder="At least 8 characters"/></>}<Field label="Specialization" name="specialization" value={item?.specialization} placeholder="e.g. Split-type installation"/><Field label="Contact number" name="contact_number" value={item?.contact_number} placeholder="09XXXXXXXXX"/><Field label="Availability" name="availability_status"><select name="availability_status" defaultValue={item?.availability_status || "available"}><option value="available">Available</option><option value="unavailable">Unavailable</option></select></Field></>}
    <div className="modal-actions"><button type="button" className="btn btn-light" onClick={onClose}>Cancel</button><button className="btn btn-primary" disabled={busy}>{busy ? "Saving..." : item ? "Save changes" : "Create"}</button></div>
  </form></div>;
}

export default App;