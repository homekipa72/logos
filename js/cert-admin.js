/* 인증번호 관리 (관리자 전용 화면)
 *
 * 관리자 전용이다. Supabase user_roles 테이블에서 role='admin'인 계정만 들어간다
 * (js/cloud-account.js refreshRole, view('certAdmin')와 openCertAdmin()이 검사한다).
 * 이 화면은 이 기기에 저장된 발급 기록(pathCertificates_v1)만 관리한다.
 * - 목록: 인증번호, 권/범위, 회원 이름, 발급일, 상태, 회원 계정
 * - 검색/필터, 상세 보기, 무효화(기록은 남기고 상태만 무효로), 재발급(새 번호)
 * - 기존 발급 기록을 절대 삭제하지 않는다. 무효화·재발급도 상태만 바꾼다.
 */
(function(){
  'use strict';
  var search='';
  var statusFilter='all';
  var categoryFilter='all';
  var selectedNo=null;
  var confirmAction=null; // 'invalidate' | 'reissue' | null

  function $(id){ return document.getElementById(id); }
  function safe(s){
    return String(s==null?'':s).replace(/[&<>"']/g, function(c){
      return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];
    });
  }
  function records(){
    if(typeof getCertificateRecords!=='function') return {};
    return getCertificateRecords()||{};
  }
  function defName(defId){
    if(typeof allBadgeDefs==='function'){
      var def=allBadgeDefs().find(function(d){ return d.id===defId; });
      if(def) return def.name||defId;
    }
    return defId;
  }
  function defCategory(defId){
    if(typeof certificateRecordCategory==='function'){
      return certificateRecordCategory({defId:defId});
    }
    return 'range';
  }
  function statusOf(r){
    if(typeof certificateStatus==='function') return certificateStatus(r);
    return (r&&r.status)||'valid';
  }
  function statusLabel(status){
    if(typeof certificateStatusLabel==='function') return certificateStatusLabel(status);
    return status==='invalid'?'무효':(status==='reissued'?'재발급됨':'유효');
  }
  function fmtDate(iso){
    if(!iso) return '—';
    try{ return new Date(iso).toLocaleDateString('ko-KR'); }catch(e){ return String(iso); }
  }

  function filteredRows(){
    var rows=Object.values(records()).sort(function(a,b){
      return new Date(b.issuedAt||0)-new Date(a.issuedAt||0);
    });
    if(statusFilter!=='all'){
      rows=rows.filter(function(r){ return statusOf(r)===statusFilter; });
    }
    if(categoryFilter!=='all'){
      rows=rows.filter(function(r){ return defCategory(r.defId)===categoryFilter; });
    }
    if(search){
      var q=search.toLowerCase();
      rows=rows.filter(function(r){
        var hay=[r.certificateNo, r.memberName, r.baptismName, r.memberEmail, r.memberId, defName(r.defId), r.defId].join(' ').toLowerCase();
        return hay.indexOf(q)>=0;
      });
    }
    return rows;
  }

  function renderCertAdmin(){
    var list=$('certAdminList');
    if(!list) return;
    var rows=filteredRows();
    var total=Object.keys(records()).length;
    var validCount=Object.values(records()).filter(function(r){ return statusOf(r)==='valid'; }).length;
    if($('certAdminSummary')) $('certAdminSummary').textContent='전체 '+total+'개 · 유효 '+validCount+'개';
    if(!rows.length){
      list.innerHTML='<p class="small muted">조건에 맞는 발급 기록이 없습니다.</p>';
    } else {
      list.innerHTML=rows.map(function(r){
        var status=statusOf(r);
        var cat=defCategory(r.defId)==='book'?'권별':'범위';
        var name=[r.memberName||'', r.baptismName||''].filter(Boolean).join(' ');
        return '<button type="button" class="badge-card unlocked cert-admin-row'+(selectedNo===r.certificateNo?' selected':'')+'" data-action="showCertAdminDetail" data-arg="'+safe(r.certificateNo)+'">'+
          '<span class="badge-name">'+safe(defName(r.defId))+'</span>'+
          '<span class="badge-line">'+safe(cat)+' · '+safe(r.certificateNo)+'</span>'+
          '<span class="small muted">'+safe(name||'이름 없음')+' · '+safe(fmtDate(r.issuedAt))+'</span>'+
          '<span class="badge-cert-chip cert-status-'+status+'">'+safe(statusLabel(status))+'</span>'+
          '</button>';
      }).join('');
    }
    renderCertAdminDetail();
  }

  function renderCertAdminDetail(){
    var box=$('certAdminDetail');
    if(!box) return;
    var r=selectedNo?records()[selectedNo]:null;
    if(!r){ box.innerHTML='<p class="small muted">목록에서 인증서를 선택하면 상세 정보와 관리 버튼이 표시됩니다.</p>'; return; }
    var status=statusOf(r);
    var cat=defCategory(r.defId)==='book'?'권별 인증서':'범위 인증서';
    var rows=[
      ['인증번호', r.certificateNo],
      ['구분', cat+' · '+defName(r.defId)],
      ['회원 이름', [r.memberName||'', r.baptismName||''].filter(Boolean).join(' ')||'—'],
      ['회원 계정', [r.memberEmail||'', r.memberId||''].filter(Boolean).join(' · ')||'로컬 발급'],
      ['발급일', fmtDate(r.issuedAt)],
      ['완독일', fmtDate(r.completedAt)],
      ['회차', r.count!=null?String(r.count)+'회차':'—'],
      ['발급 순번', r.seq!=null?'#'+r.seq:'—'],
      ['순례 기간', r.periodStart?r.periodStart+' ~ '+fmtDate(r.completedAt):'—'],
      ['말씀의 길', r.planName||'—'],
      ['상태', statusLabel(status)],
      ['재발급 원본', r.reissuedFrom||'—']
    ];
    var html='<dl class="cert-admin-detail">'+rows.map(function(pair){
      return '<div class="cert-admin-detail-row"><dt>'+safe(pair[0])+'</dt><dd>'+safe(pair[1])+'</dd></div>';
    }).join('')+'</dl>';
    if(status==='valid'){
      if(confirmAction==='invalidate'){
        html+='<div class="badge-delete-confirm"><p class="small m-0">이 인증서를 무효화하시겠습니까? 기록은 남고 상태만 무효가 됩니다.</p>'+
          '<div class="row badge-share-actions mt-10">'+
          '<button type="button" class="badge-cert-action badge-cert-delete" data-action="confirmCertAdminInvalidate">무효화</button>'+
          '<button type="button" class="alt" data-action="cancelCertAdminConfirm">취소</button></div></div>';
      } else if(confirmAction==='reissue'){
        html+='<div class="badge-delete-confirm"><p class="small m-0">새 인증번호로 재발급하시겠습니까? 기존 인증서는 "재발급됨" 상태로 남습니다.</p>'+
          '<div class="row badge-share-actions mt-10">'+
          '<button type="button" class="badge-cert-action" data-action="confirmCertAdminReissue">재발급</button>'+
          '<button type="button" class="alt" data-action="cancelCertAdminConfirm">취소</button></div></div>';
      } else {
        html+='<div class="row badge-share-actions mt-12">'+
          '<button type="button" class="badge-cert-action badge-cert-delete" data-action="requestCertAdminInvalidate">무효화</button>'+
          '<button type="button" class="badge-cert-action" data-action="requestCertAdminReissue">재발급</button>'+
          '<button type="button" class="alt" data-action="closeCertAdminDetail">닫기</button></div>';
      }
    } else {
      html+='<p class="small muted">무효·재발급된 인증서는 다시 유효로 되돌릴 수 없습니다. 필요하면 새로 발급해 주세요.</p>';
    }
    box.innerHTML=html;
  }

  function showCertAdminDetail(no){
    selectedNo=no;
    confirmAction=null;
    renderCertAdmin();
  }
  function openCertAdmin(){
    if(!(typeof window!=='undefined'&&window.cloudAccount&&window.cloudAccount.isAdmin)){
      if(typeof toast==='function') toast('관리자 화면 권한이 필요합니다.');
      return;
    }
    if(typeof view==='function') view('certAdmin');
    renderCertAdmin();
  }
  function requestCertAdminInvalidate(){ confirmAction='invalidate'; renderCertAdminDetail(); }
  function requestCertAdminReissue(){ confirmAction='reissue'; renderCertAdminDetail(); }
  function cancelCertAdminConfirm(){ confirmAction=null; renderCertAdminDetail(); }
  function closeCertAdminDetail(){ selectedNo=null; confirmAction=null; renderCertAdmin(); }
  function confirmCertAdminInvalidate(){
    if(!selectedNo) return;
    if(typeof setCertificateStatus==='function') setCertificateStatus(selectedNo,'invalid');
    confirmAction=null;
    if(typeof toast==='function') toast('인증서를 무효화했습니다. 기록은 그대로 남습니다.');
    renderCertAdmin();
  }
  function confirmCertAdminReissue(){
    if(!selectedNo) return;
    var newNo=null;
    if(typeof reissueCertificateRecord==='function') newNo=reissueCertificateRecord(selectedNo);
    confirmAction=null;
    if(newNo){
      if(typeof toast==='function') toast('새 인증번호로 재발급했습니다: '+newNo);
      selectedNo=newNo;
    }
    renderCertAdmin();
  }
  function setCertAdminSearch(value){ search=String(value||'').trim(); renderCertAdmin(); }
  function setCertAdminStatusFilter(value){ statusFilter=value||'all'; renderCertAdmin(); }
  function setCertAdminCategoryFilter(value){ categoryFilter=value||'all'; renderCertAdmin(); }

  window.renderCertAdmin=renderCertAdmin;
  window.openCertAdmin=openCertAdmin;
  window.showCertAdminDetail=showCertAdminDetail;
  window.requestCertAdminInvalidate=requestCertAdminInvalidate;
  window.requestCertAdminReissue=requestCertAdminReissue;
  window.cancelCertAdminConfirm=cancelCertAdminConfirm;
  window.closeCertAdminDetail=closeCertAdminDetail;
  window.confirmCertAdminInvalidate=confirmCertAdminInvalidate;
  window.confirmCertAdminReissue=confirmCertAdminReissue;
  window.setCertAdminSearch=setCertAdminSearch;
  window.setCertAdminStatusFilter=setCertAdminStatusFilter;
  window.setCertAdminCategoryFilter=setCertAdminCategoryFilter;
})();
