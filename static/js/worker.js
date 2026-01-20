const prices = {
    Cement: 450,
    Bricks: 8
};

function calculateTotal(){
    const product = document.getElementById("product").value;
    const qty = Number(document.getElementById("qty").value);

    if(product && qty){
        document.getElementById("total").value = prices[product] * qty;
    } else {
        document.getElementById("total").value = "";
    }
}

async function submitOrder(){
    const worker = document.getElementById("worker").value;
    const customer = document.getElementById("customer").value;
    const product = document.getElementById("product").value;
    const qty = document.getElementById("qty").value;

    if(!customer || !product || !qty){
        alert("Fill all details");
        return;
    }

    await fetch("/worker/save_order",{
        method:"POST",
        headers:{ "Content-Type":"application/json" },
        body:JSON.stringify({
            worker, customer, product, qty, status:"Pending"
        })
    });

    document.getElementById("msg").innerText =
        `✅ Order submitted by ${worker}`;

    document.getElementById("customer").value="";
    document.getElementById("product").value="";
    document.getElementById("qty").value="";
    document.getElementById("total").value="";
}
